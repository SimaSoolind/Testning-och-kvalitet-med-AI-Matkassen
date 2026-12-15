import { describe, expect, test, vi } from 'vitest';

import { Bestallningar } from '../../src/bestallningar';
import { Kundregister } from '../../src/kunder';
import { delsumma, hittaKasse, summera } from '../../src/pris';

// Starkare tester i stället för tre svaga tester som inte kunde bli röda
// (föreläsning D3-F4, del 1). Facit kommer ur krav/user-stories.md, inte ur koden.

const vego = hittaKasse('vego');

describe('tester som kan bli röda', () => {
  // Ersätter "noll kassar går inte att beställa" i pris.test.ts, som bara frågade i catch.
  // US-1 punkt 2: färre än 1 kasse avvisas med OGILTIGT_ANTAL.
  test('noll kassar avvisas med OGILTIGT_ANTAL', () => {
    expect(() => delsumma(vego, 0)).toThrow(expect.objectContaining({ kod: 'OGILTIGT_ANTAL' }));
  });

  // Ersätter "en beställning går att summera" i pris.test.ts, som bara frågade toBeDefined.
  // US-2: vegokassen kostar 549 kr. Under 800 kr är frakten 59 kr, alltså 608 kr att betala.
  // Momsen är 60800 × 12 / 112 = 6514,3, avrundat 6514 öre.
  test('en vegokasse summeras till 608 kr, varav 65,14 kr moms', () => {
    expect(summera(vego, 1, 0)).toEqual({
      delsummaOre: 54900,
      rabattOre: 0,
      fraktOre: 5900,
      attBetalaOre: 60800,
      momsOre: 6514,
    });
  });

  // Ersätter "kunden debiteras när beställningen läggs" i bestallningar.test.ts,
  // som bara anropade sin egen låtsasbetaltjänst och aldrig koden i src/.
  // US-1 punkt 1 och US-2: en vegokasse ger en betald beställning på 608 kr.
  test('en beställning debiterar kunden 608 kr för en vegokasse', async () => {
    const kunder = new Kundregister();
    const kund = kunder.registrera({ namn: 'Anna Svensson', epost: 'anna@example.com', postnummer: '11455' });

    // Låtsasbetaltjänst som antecknar vad den blev ombedd att debitera
    const debiteringar: Array<{ kundId: string; beloppOre: number }> = [];
    const betaltjanst = {
      debitera: async (kundId: string, beloppOre: number) => {
        debiteringar.push({ kundId, beloppOre });
        return { referens: 'bet-1' };
      },
      aterbetala: vi.fn(),
    };
    const aviserare = { skicka: vi.fn().mockResolvedValue(undefined) };
    const bestallningar = new Bestallningar(kunder, betaltjanst, aviserare);

    // Onsdag 4 november 2026, före bryttiden för vecka 46
    const nu = new Date('2026-11-04T10:00:00Z');
    const bestallning = await bestallningar.lagg({ kundId: kund.id, kasse: 'vego', antal: 1, vecka: '2026-W46' }, nu);

    expect(debiteringar).toEqual([{ kundId: kund.id, beloppOre: 60800 }]);
    expect(bestallning.status).toBe('BETALD');
    expect(bestallning.betalningsreferens).toBe('bet-1');
  });
});
