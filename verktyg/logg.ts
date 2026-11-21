import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Loggrad } from '../src/logg';

// Söker i loggfilerna i incident/ och skriver ut träffarna i tidsordning, från alla tjänster.
// Kör: npm run logg -- req-f83605
// Flera sökord ger de rader som innehåller alla orden:
//      npm run logg -- plocklista 2026-W46

const sokord = process.argv.slice(2);
if (sokord.length === 0) {
  console.error('Användning: npm run logg -- <sökord> [fler sökord]');
  process.exit(1);
}

const MAPP = 'incident';
const rader = readdirSync(MAPP)
  .filter((fil) => fil.endsWith('.jsonl'))
  .flatMap((fil) => readFileSync(join(MAPP, fil), 'utf8').split('\n'))
  .filter((rad) => rad.trim() !== '' && sokord.every((ord) => rad.includes(ord)))
  .map((rad) => JSON.parse(rad) as Loggrad)
  .sort((a, b) => a.ts.localeCompare(b.ts));

for (const { ts, tjanst, niva, korrelationsId, handelse, ...falt } of rader) {
  const ovrigt = Object.entries(falt)
    .map(([namn, varde]) => `${namn}=${JSON.stringify(varde)}`)
    .join(' ');
  const markering = niva === 'info' ? ' ' : '!';
  console.log(
    `${ts} ${markering} ${tjanst.padEnd(9)} ${korrelationsId.padEnd(10)} ${handelse.padEnd(21)} ${ovrigt}`,
  );
}
console.log(`\n${rader.length} rader. Tiderna är UTC. Ett utropstecken betyder varning eller fel.`);
