// Verktyg för att köra kommandon och läsa filer
import child_process from 'node:child_process';
import fs from 'node:fs';

// Läs det Claude Code skickar in
const indata = JSON.parse(fs.readFileSync(0, 'utf8').trim());

// Har agenten redan skickats tillbaka en gång? Då får den stanna, annars blir det en evig loop
if (indata.stop_hook_active) process.exit(0);

try {
  // Kör alla enhets- och integrationstester
  child_process.execSync('npm test', {
    cwd: process.env.CLAUDE_PROJECT_DIR,
    stdio: 'pipe',
  });
} catch (fel) {
  // Rött: skicka sista 60 raderna till agenten och stoppa
  const rader = `${fel.stdout}${fel.stderr}`.split('\n');
  console.error('Sviten är röd:');
  console.error(rader.slice(-60).join('\n'));
  process.exit(2);
}