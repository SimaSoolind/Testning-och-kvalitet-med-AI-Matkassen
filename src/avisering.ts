export type Avisering = { kundId: string; text: string };

/** Det som Matkassen behöver av en tjänst som skickar meddelanden till kunden. */
export interface Aviserare {
  skicka(kundId: string, text: string): Promise<void>;
}

const vanta = (ms: number) => new Promise<void>((klar) => setTimeout(klar, ms));

/**
 * Står i stället för den riktiga aviseringstjänsten. Den skickar inget, men den
 * tar olika lång tid på sig, som ett nätverksanrop gör, och sparar det som skickats.
 */
export class SimuleradAviserare implements Aviserare {
  readonly skickade: Avisering[] = [];

  constructor(private readonly installningar = { minstMs: 60, mestMs: 140 }) {}

  async skicka(kundId: string, text: string): Promise<void> {
    const { minstMs, mestMs } = this.installningar;
    await vanta(minstMs + Math.random() * (mestMs - minstMs));
    this.skickade.push({ kundId, text });
  }
}
