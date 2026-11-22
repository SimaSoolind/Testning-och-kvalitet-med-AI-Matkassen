import { spawn, spawnSync } from 'node:child_process';
import { cpSync, createWriteStream, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

// Kör uppgifterna i matning/uppgifter.json med Claude Code och sparar ett spår per körning.
// Kör: npm run matning -- <antal körningar per uppgift> [del av uppgiftens namn]
//
// En uppgift i matning/uppgifter.json:
//   { "namn": "us2-med", "prompt": "/testplan US-2" }
//   { "namn": "us2-utan", "prompt": "Ta fram en testplan för ...", "skills": false }
//   { "namn": "frakt", "prompt": "Rätta ...", "arbetskopia": "drift-2.14.1" }
//
// skills: false   agenten körs utan skills, för jämförelsen med och utan
// arbetskopia     agenten får en egen kopia av koden och får ändra filer där.
//                 true ger senaste incheckningen. En tagg eller en incheckning, till exempel
//                 "drift-2.14.1", ger koden som den såg ut då, med riggen (.claude/) som den
//                 ser ut nu. Kopian hamnar i .arbetskopior/<namn>-<nr> och hittar paketen i
//                 repots node_modules. Mappen matning/ tas bort ur kopian, så att agenten inte
//                 ser bedömningen.
//
// Agenten körs med projektets inställningar, inte med dina egna. Det som mäts är riggen i repot.
// Miljövariabeln MODELL väljer modell, till exempel claude-sonnet-5-5.

type Uppgift = {
  namn: string;
  prompt: string;
  skills?: boolean;
  arbetskopia?: boolean | string;
};

const [antalText, urval = ''] = process.argv.slice(2);
const antal = Number(antalText);
if (!Number.isInteger(antal) || antal < 1) {
  console.error('Användning: npm run matning -- <antal körningar per uppgift> [del av namnet]');
  process.exit(1);
}

const uppgifter: Uppgift[] = JSON.parse(readFileSync('matning/uppgifter.json', 'utf8'));
const valda = uppgifter.filter((u) => u.namn.includes(urval));
mkdirSync('matning/korningar', { recursive: true });

function arbetskopia(namn: string, fran: true | string): string {
  const mapp = resolve('.arbetskopior', namn);
  const version = fran === true ? 'HEAD' : fran;
  if (existsSync(mapp)) {
    spawnSync(`git worktree remove --force "${mapp}"`, { shell: true });
  }
  const skapad = spawnSync(`git worktree add --detach "${mapp}" ${version}`, { shell: true });
  if (skapad.status !== 0) throw new Error(`Kunde inte skapa arbetskopian ${mapp}`);
  rmSync(join(mapp, 'matning'), { recursive: true, force: true });
  if (fran !== true && existsSync('.claude')) {
    // Gammal kod, dagens rigg: skills, subagenter, hooks och regler följer med.
    rmSync(join(mapp, '.claude'), { recursive: true, force: true });
    cpSync('.claude', join(mapp, '.claude'), { recursive: true });
  }
  return mapp;
}

function kor(uppgift: Uppgift, nr: number): Promise<void> {
  const namn = `${uppgift.namn}-${nr}`;
  const sparfil = `matning/korningar/${namn}.jsonl`;
  const flaggor = ['-p', '--output-format', 'stream-json', '--verbose'];
  // Bara projektets inställningar och projektets MCP-servrar, inte de som hör till ditt konto.
  flaggor.push('--setting-sources', 'project,local', '--strict-mcp-config');
  if (existsSync('.mcp.json')) flaggor.push('--mcp-config', '.mcp.json');
  if (uppgift.skills === false) flaggor.push('--disable-slash-commands');
  if (uppgift.arbetskopia) {
    // I kopian får agenten ändra filer och köra testerna, inget annat.
    flaggor.push('--permission-mode', 'acceptEdits');
    flaggor.push('--allowedTools', '"Bash(npm test:*)"', '"Bash(npm run test:*)"');
  }
  if (process.env.MODELL) flaggor.push('--model', process.env.MODELL);
  const mapp = uppgift.arbetskopia ? arbetskopia(namn, uppgift.arbetskopia) : process.cwd();

  return new Promise((klar) => {
    const agent = spawn(`claude ${flaggor.join(' ')}`, {
      cwd: mapp,
      shell: true,
      stdio: ['pipe', 'pipe', 'inherit'],
    });
    const fil = createWriteStream(sparfil);
    agent.stdout.pipe(fil);
    agent.stdin.end(uppgift.prompt);
    fil.on('close', () => {
      const sista = readFileSync(sparfil, 'utf8').trim().split('\n').at(-1) ?? '{}';
      const r = JSON.parse(sista);
      const sekunder = Math.round((r.duration_ms ?? 0) / 1000);
      const kostnad = (r.total_cost_usd ?? 0).toFixed(2);
      console.log(
        `${namn}: ${r.subtype ?? 'inget resultat'} · ${r.num_turns ?? '?'} turer · ${sekunder} s · cirka ${kostnad} USD`,
      );
      klar();
    });
  });
}

for (const uppgift of valda) {
  for (let nr = 1; nr <= antal; nr++) await kor(uppgift, nr);
}
console.log(`\nSpåren ligger i matning/korningar. Läs ett med: npm run spar -- <fil>`);
