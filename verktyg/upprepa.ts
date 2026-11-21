import { spawnSync } from 'node:child_process';

// Kör en eller flera testfiler många gånger och räknar hur många körningar som blir röda.
// Kör: npm run upprepa -- 20 tests/instabila/avisering.test.ts
// Allt efter antalet skickas vidare till vitest, till exempel -t "namn" eller --sequence.shuffle.

const [antalText, ...resten] = process.argv.slice(2);
const antal = Number(antalText);

if (!Number.isInteger(antal) || antal < 1 || resten.length === 0) {
  console.error('Användning: npm run upprepa -- <antal> <testfil> [fler flaggor till vitest]');
  process.exit(1);
}

// Testerna i tests/instabila har en egen konfiguration.
const instabila = resten.some((del) => del.replaceAll('\\', '/').includes('tests/instabila'));
const kommando = [
  'npx',
  'vitest',
  'run',
  ...(instabila ? ['--config', 'vitest.instabila.config.ts'] : []),
]
  .concat(resten.map((del) => (del.includes(' ') ? `"${del}"` : del)))
  .join(' ');

let roda = 0;
for (let varv = 1; varv <= antal; varv++) {
  const resultat = spawnSync(kommando, { shell: true, stdio: 'ignore' });
  const rod = resultat.status !== 0;
  if (rod) roda += 1;
  process.stdout.write(rod ? 'x' : '.');
}

console.log(`\n${roda} av ${antal} körningar röda (${Math.round((roda / antal) * 100)} %)`);
