import { readFileSync } from 'node:fs';

// Skriver ut ett sessionsspår från npm run matning, en rad per steg.
// Kör: npm run spar -- matning/korningar/us2-med-1.jsonl
//
// Varje rad i spårfilen är en händelse i JSON: det agenten skrev, verktyget den anropade
// och det verktyget svarade. Här visas de i ordning, förkortade.

const [fil] = process.argv.slice(2);
if (!fil) {
  console.error('Användning: npm run spar -- <spårfil>');
  process.exit(1);
}

type Block = {
  type: string;
  text?: string;
  name?: string;
  input?: Record<string, unknown>;
  content?: unknown;
  is_error?: boolean;
};

const kort = (text: string, langd: number) => {
  const enRad = text.replace(/\s+/g, ' ').trim();
  return enRad.length > langd ? `${enRad.slice(0, langd)}…` : enRad;
};

// Det viktigaste i ett verktygsanrop: vilken fil, vilket kommando eller vilket sökord.
function indata(input: Record<string, unknown> = {}): string {
  const nyckel = ['file_path', 'command', 'pattern', 'skill', 'path', 'description'].find(
    (n) => typeof input[n] === 'string',
  );
  const varde = nyckel ? String(input[nyckel]) : JSON.stringify(input);
  return kort(
    varde.replaceAll('\\', '/').replace(process.cwd().replaceAll('\\', '/') + '/', ''),
    90,
  );
}

let steg = 0;
for (const rad of readFileSync(fil, 'utf8').split('\n')) {
  if (rad.trim() === '') continue;
  const h = JSON.parse(rad);

  if (h.type === 'system' && h.subtype === 'init') {
    console.log(`start     modell ${h.model} · ${h.tools?.length ?? 0} verktyg`);
  }
  if (h.type === 'assistant') {
    for (const block of h.message.content as Block[]) {
      if (block.type === 'text' && block.text?.trim()) {
        console.log(`${String(++steg).padStart(3)}  text      ${kort(block.text, 100)}`);
      }
      if (block.type === 'tool_use') {
        console.log(
          `${String(++steg).padStart(3)}  ${(block.name ?? '').padEnd(9)} ${indata(block.input)}`,
        );
      }
    }
  }
  if (h.type === 'user' && Array.isArray(h.message?.content)) {
    for (const block of h.message.content as Block[]) {
      if (block.type !== 'tool_result') continue;
      const svar =
        typeof block.content === 'string' ? block.content : JSON.stringify(block.content);
      const fel = block.is_error ? 'FEL ' : '';
      console.log(
        `       svar    ${fel}${svar.length} tecken${block.is_error ? `: ${kort(svar, 80)}` : ''}`,
      );
    }
  }
  if (h.type === 'result') {
    const sekunder = Math.round(h.duration_ms / 1000);
    console.log(
      `slut      ${h.subtype} · ${h.num_turns} turer · ${sekunder} s · cirka ${h.total_cost_usd.toFixed(2)} USD`,
    );
  }
}
