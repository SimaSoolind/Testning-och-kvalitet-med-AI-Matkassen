import { mkdirSync, writeFileSync } from 'node:fs';

import { generera } from './testdata';

// Skriver syntetisk testdata till testdata/data.json och skriver ut en rapport.
// Kör: npx tsx verktyg/gen-testdata.ts --antal 200 --seed 42

/** Läser ett tal efter en flagga, till exempel --antal 200. */
function flagga(namn: string, standardvarde: number): number {
  const plats = process.argv.indexOf(`--${namn}`);
  if (plats === -1) {
    return standardvarde;
  }
  const varde = Number(process.argv[plats + 1]);
  if (!Number.isInteger(varde) || varde < 1) {
    console.error(`--${namn} ska vara ett heltal större än 0`);
    process.exit(1);
  }
  return varde;
}

const data = generera(flagga('antal', 200), flagga('seed', 42));

mkdirSync('testdata', { recursive: true });
writeFileSync('testdata/data.json', JSON.stringify(data, null, 2));

// Rapport: antal kunder, kantfall, allergier och fördelningen mellan kassarna
const antalKunder = data.kunder.length;
const antalKantfall = data.kunder.filter((kund) => kund.kantfall !== '').length;
const antalMedAllergi = data.kunder.filter((kund) => kund.allergier.length > 0).length;
const antalBestallningar = data.bestallningar.length;

/** Andel i procent med en decimal. */
function procent(del: number, helhet: number): string {
  return ((del / helhet) * 100).toFixed(1);
}

console.log(`Seed: ${data.seed}`);
console.log(`Kunder: ${antalKunder}`);
console.log(`Kantfall: ${antalKantfall} (${procent(antalKantfall, antalKunder)} %)`);
console.log(`Med allergi: ${antalMedAllergi}`);
console.log(`Beställningar: ${antalBestallningar}`);
for (const kasse of ['snabb', 'vego', 'familj']) {
  const antal = data.bestallningar.filter((bestallning) => bestallning.kasse === kasse).length;
  console.log(`  ${kasse} ${procent(antal, antalBestallningar)} %`);
}
console.log('Fil: testdata/data.json');
