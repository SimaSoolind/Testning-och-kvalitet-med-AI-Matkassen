// Verktyg för att köra kommandon, läsa filer och hantera sökvägar
import child_process from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// Läs det Claude Code skickar in och ta ut filen som ändrades
const indata = JSON.parse(fs.readFileSync(0, 'utf8').trim());
const fil = (indata.tool_input?.file_path ?? '').split(path.sep).join('/');

// Bara kodfiler och enhets-/integrationstester ska köra tester (e2e är för långsamt)
const arKod = /(^|\/)(src|tests\/enhet|tests\/integration)\/.*\.ts$/.test(fil);

// Är det inte en kodfil? Avsluta tyst, inget ska köras
if (!arKod) process.exit(0);

try {
  // Kör bara de tester som använder den ändrade filen
  child_process.execSync(`npx vitest related "${fil}" --run`, {
    cwd: process.env.CLAUDE_PROJECT_DIR,
    stdio: 'pipe',
  });
} catch (fel) {
  // Rött: skicka sista 60 raderna till agenten och stoppa med exit 2
  const rader = `${fel.stdout}${fel.stderr}`.split('\n');
  console.error('Berörda tester är röda:');
  console.error(rader.slice(-60).join('\n'));
  process.exit(2);
}