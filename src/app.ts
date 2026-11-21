import { readFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SimuleradAviserare, type Aviserare } from './avisering';
import { Bestallningar } from './bestallningar';
import { SimuleradBetaltjanst, type Betaltjanst } from './betalning';
import { Fel } from './fel';
import { Kundregister } from './kunder';
import { kommandeVeckor } from './leverans';
import { nyttKorrelationsId, tystLogg, type Logg } from './logg';
import { KASSAR } from './pris';

export type Beroenden = {
  klocka?: () => Date;
  kunder?: Kundregister;
  betaltjanst?: Betaltjanst;
  aviserare?: Aviserare;
  logg?: Logg;
};

const PUBLIKT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

const INNEHALLSTYP: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

async function lasJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  let text = '';
  for await (const bit of req) text += bit;
  if (text === '') return {};
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Fel('OGILTIG_JSON', 400);
  }
}

/**
 * Bygger Matkassens API. Det som ligger utanför systemet (klocka, betaltjänst,
 * aviseringstjänst) skickas in, så att ett test kan byta ut det.
 */
export function skapaApp(beroenden: Beroenden = {}) {
  const klocka = beroenden.klocka ?? (() => new Date());
  const kunder = beroenden.kunder ?? new Kundregister();
  const betaltjanst =
    beroenden.betaltjanst ?? new SimuleradBetaltjanst({ felandel: 0, svarstidMs: 5 });
  const aviserare = beroenden.aviserare ?? new SimuleradAviserare({ minstMs: 1, mestMs: 5 });
  const logg = beroenden.logg ?? tystLogg;
  const bestallningar = new Bestallningar(kunder, betaltjanst, aviserare);

  async function hantera(req: IncomingMessage, sokvag: string, sok: URLSearchParams) {
    const metod = req.method ?? 'GET';
    const delar = sokvag.split('/').filter(Boolean);

    if (metod === 'GET' && sokvag === '/kassar') {
      return { status: 200, svar: KASSAR };
    }
    if (metod === 'GET' && sokvag === '/leveransveckor') {
      return { status: 200, svar: kommandeVeckor(klocka()) };
    }
    if (metod === 'POST' && sokvag === '/kunder') {
      const data = await lasJson(req);
      const kund = kunder.registrera({
        namn: String(data.namn ?? ''),
        epost: String(data.epost ?? ''),
        postnummer: String(data.postnummer ?? ''),
        allergier: Array.isArray(data.allergier) ? data.allergier.map(String) : [],
      });
      return { status: 201, svar: kund };
    }
    if (metod === 'GET' && delar[0] === 'kunder' && delar.length === 2) {
      return { status: 200, svar: kunder.hamta(delar[1]) };
    }
    if (metod === 'POST' && sokvag === '/bestallningar') {
      const data = await lasJson(req);
      const bestallning = await bestallningar.lagg(
        {
          kundId: String(data.kundId ?? ''),
          kasse: String(data.kasse ?? ''),
          antal: Number(data.antal),
          vecka: String(data.vecka ?? ''),
          rabattkod: data.rabattkod ? String(data.rabattkod) : undefined,
        },
        klocka(),
      );
      return { status: 201, svar: bestallning };
    }
    if (metod === 'GET' && delar[0] === 'bestallningar' && delar.length === 2) {
      return { status: 200, svar: bestallningar.hamta(delar[1]) };
    }
    if (metod === 'DELETE' && delar[0] === 'bestallningar' && delar.length === 2) {
      return { status: 200, svar: await bestallningar.avboka(delar[1], klocka()) };
    }
    if (metod === 'GET' && sokvag === '/plocklista') {
      return { status: 200, svar: bestallningar.plocklista(sok.get('vecka') ?? '') };
    }
    return undefined;
  }

  async function skickaFil(res: ServerResponse, sokvag: string): Promise<boolean> {
    const namn = sokvag === '/' ? 'index.html' : sokvag.slice(1);
    if (!/^[\w.-]+$/.test(namn)) return false;
    const andelse = namn.slice(namn.lastIndexOf('.'));
    try {
      const innehall = await readFile(join(PUBLIKT, namn));
      res.writeHead(200, { 'content-type': INNEHALLSTYP[andelse] ?? 'application/octet-stream' });
      res.end(innehall);
      return true;
    } catch {
      return false;
    }
  }

  return async function app(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const rubrik = req.headers['x-korrelations-id'];
    const korrelationsId = typeof rubrik === 'string' ? rubrik : nyttKorrelationsId();
    const start = Date.now();

    const svara = (status: number, svar: unknown) => {
      res.writeHead(status, {
        'content-type': 'application/json; charset=utf-8',
        'x-korrelations-id': korrelationsId,
      });
      res.end(JSON.stringify(svar));
      logg({
        ts: klocka().toISOString(),
        tjanst: 'api',
        niva: status >= 500 ? 'fel' : status >= 400 ? 'varning' : 'info',
        korrelationsId,
        handelse: 'svar',
        metod: req.method,
        sokvag: url.pathname,
        status,
        ms: Date.now() - start,
      });
    };

    try {
      const resultat = await hantera(req, url.pathname, url.searchParams);
      if (resultat) return svara(resultat.status, resultat.svar);
      if (req.method === 'GET' && (await skickaFil(res, url.pathname))) return;
      svara(404, { fel: 'SIDAN_SAKNAS' });
    } catch (fel) {
      if (fel instanceof Fel) return svara(fel.status, { fel: fel.kod });
      svara(500, { fel: 'INTERNT_FEL' });
    }
  };
}
