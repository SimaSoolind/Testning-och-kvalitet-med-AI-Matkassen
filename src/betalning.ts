import { Fel } from './fel';

export type Kvitto = { referens: string };

/** Det som Matkassen behöver av en betaltjänst. */
export interface Betaltjanst {
  debitera(kundId: string, beloppOre: number): Promise<Kvitto>;
  aterbetala(referens: string): Promise<void>;
}

const vanta = (ms: number) => new Promise<void>((klar) => setTimeout(klar, ms));

/**
 * Står i stället för den riktiga betaltjänsten, som ligger hos en annan leverantör.
 * Den svarar efter en stund och kan, precis som en riktig tjänst, ibland inte svara alls.
 */
export class SimuleradBetaltjanst implements Betaltjanst {
  private nastaNummer = 1;

  constructor(
    private readonly installningar: { felandel: number; svarstidMs: number } = {
      felandel: 0.15,
      svarstidMs: 20,
    },
  ) {}

  async debitera(_kundId: string, beloppOre: number): Promise<Kvitto> {
    await vanta(this.installningar.svarstidMs);
    if (beloppOre <= 0) throw new Fel('OGILTIGT_BELOPP', 400);
    if (Math.random() < this.installningar.felandel) {
      throw new Fel('BETALTJANST_SVARAR_INTE', 502);
    }
    return { referens: `bet-${this.nastaNummer++}` };
  }

  async aterbetala(_referens: string): Promise<void> {
    await vanta(this.installningar.svarstidMs);
  }
}
