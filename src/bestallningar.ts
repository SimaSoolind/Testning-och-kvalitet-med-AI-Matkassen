import type { Aviserare } from './avisering';
import type { Betaltjanst } from './betalning';
import { Fel } from './fel';
import type { Kundregister } from './kunder';
import { arForeBryttid } from './leverans';
import { hittaKasse, summera, type Summering } from './pris';
import { rabattprocent } from './rabattkoder';

export type NyBestallning = {
  kundId: string;
  kasse: string;
  antal: number;
  vecka: string;
  rabattkod?: string;
};

export type Bestallning = Summering & {
  id: string;
  kundId: string;
  kasse: string;
  antal: number;
  vecka: string;
  rabattkod?: string;
  status: 'BETALD' | 'AVBOKAD';
  betalningsreferens: string;
  skapad: string;
};

export class Bestallningar {
  private bestallningar = new Map<string, Bestallning>();
  private nastaNummer = 5001;

  constructor(
    private readonly kunder: Kundregister,
    private readonly betaltjanst: Betaltjanst,
    private readonly aviserare: Aviserare,
  ) {}

  async lagg(ny: NyBestallning, nu: Date): Promise<Bestallning> {
    const kund = this.kunder.hamta(ny.kundId);
    const kasse = hittaKasse(ny.kasse);
    if (!arForeBryttid(nu, ny.vecka)) throw new Fel('BRYTTID_PASSERAD', 409);

    const tidigare = this.forKund(kund.id).filter((b) => b.status === 'BETALD').length;
    const procent = rabattprocent(ny.rabattkod, tidigare, nu);
    const summering = summera(kasse, ny.antal, procent);

    const kvitto = await this.betaltjanst.debitera(kund.id, summering.attBetalaOre);

    const bestallning: Bestallning = {
      id: `b-${this.nastaNummer++}`,
      kundId: kund.id,
      kasse: kasse.id,
      antal: ny.antal,
      vecka: ny.vecka,
      rabattkod: ny.rabattkod,
      ...summering,
      status: 'BETALD',
      betalningsreferens: kvitto.referens,
      skapad: nu.toISOString(),
    };
    this.bestallningar.set(bestallning.id, bestallning);

    // Kunden ska inte behöva vänta på att meddelandet går iväg.
    void this.aviserare.skicka(
      kund.id,
      `Tack! ${ny.antal} st ${kasse.namn} levereras tisdag vecka ${ny.vecka.slice(6)}.`,
    );

    return bestallning;
  }

  async avboka(id: string, nu: Date): Promise<Bestallning> {
    const bestallning = this.hamta(id);
    if (bestallning.status === 'AVBOKAD') return bestallning;
    if (!arForeBryttid(nu, bestallning.vecka)) throw new Fel('BRYTTID_PASSERAD', 409);

    await this.betaltjanst.aterbetala(bestallning.betalningsreferens);
    bestallning.status = 'AVBOKAD';
    void this.aviserare.skicka(bestallning.kundId, `Beställning ${id} är avbokad.`);
    return bestallning;
  }

  hamta(id: string): Bestallning {
    const bestallning = this.bestallningar.get(id);
    if (!bestallning) throw new Fel('BESTALLNING_SAKNAS', 404);
    return bestallning;
  }

  forKund(kundId: string): Bestallning[] {
    return [...this.bestallningar.values()].filter((b) => b.kundId === kundId);
  }

  /** Det köket ska packa för en leveransvecka. */
  plocklista(vecka: string): Bestallning[] {
    return [...this.bestallningar.values()].filter(
      (b) => b.vecka === vecka && b.status === 'BETALD',
    );
  }
}
