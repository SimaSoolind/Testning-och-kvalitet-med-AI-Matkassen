import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Räknar testerna per nivå, så att fördelningen i sviten syns.
// Kör: npm run fordelning

const NIVAER = [
  { namn: 'Enhet', mapp: 'tests/enhet' },
  { namn: 'Integration', mapp: 'tests/integration' },
  { namn: 'E2e', mapp: 'tests/e2e' },
];

function raknaTester(mapp: string): number {
  return readdirSync(mapp)
    .filter((fil) => /\.(test|spec)\.ts$/.test(fil))
    .map((fil) => readFileSync(join(mapp, fil), 'utf8'))
    .reduce((summa, text) => summa + (text.match(/^\s*test\(/gm) ?? []).length, 0);
}

const antal = NIVAER.map((niva) => ({ ...niva, tester: raknaTester(niva.mapp) }));
const totalt = antal.reduce((summa, niva) => summa + niva.tester, 0);

console.log('Nivå          Tester  Andel');
for (const niva of antal) {
  const andel = Math.round((niva.tester / totalt) * 100);
  console.log(
    `${niva.namn.padEnd(12)}  ${String(niva.tester).padStart(6)}  ${String(andel).padStart(4)} %  ${'█'.repeat(Math.round(andel / 4))}`,
  );
}
console.log(`${'Totalt'.padEnd(12)}  ${String(totalt).padStart(6)}`);
