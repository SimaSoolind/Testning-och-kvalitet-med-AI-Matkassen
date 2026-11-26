// Verktyg för att läsa filer och hantera sökvägar
import fs from 'node:fs';
import path from 'node:path';

// Läs det Claude Code skickar in (JSON) och gör om det till ett objekt
const indata = JSON.parse(fs.readFileSync(0, 'utf8').trim());

// Vilken fil vill agenten ändra? Gör om \ till / så det funkar på alla datorer
const fil = (indata.tool_input?.file_path ?? '').split(path.sep).join('/');

// Är det en testfil? (ligger i tests/ och slutar på .test.ts eller .spec.ts)
const arTestfil = /(^|\/)tests\/.*\.(test|spec)\.ts$/.test(fil);

// Finns testfilen redan? Då stoppar vi agenten
if (arTestfil && fs.existsSync(fil)) {
  console.error(`Stoppad: ${fil} är ett test som redan finns.`);
  console.error('Agenten ändrar inte befintliga tester.');
  console.error('Beskriv ändringen och varför, så avgör en människa.');
  console.error('Nya testfiler får du skapa.');
  process.exit(2);
}