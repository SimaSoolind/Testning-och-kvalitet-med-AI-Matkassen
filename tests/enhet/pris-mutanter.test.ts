import { describe, expect, test } from 'vitest';

import { delsumma, frakt, hittaKasse, rabatt, summera } from '../../src/pris';

// Fel som ska kastas: koden och HTTP-statusen är en del av kontraktet.
const fel = (kod: string) => expect.objectContaining({ kod, status: 400 });

describe('pris: kassarna', () => {
  test('varje kasse har rätt id, namn, pris och portioner', () => {
    expect(hittaKasse('snabb')).toEqual({
      id: 'snabb',
      namn: 'Snabbkassen',
      prisOre: 40000,
      portioner: 2,
    });
    expect(hittaKasse('vego')).toEqual({
      id: 'vego',
      namn: 'Vegokassen',
      prisOre: 54900,
      portioner: 4,
    });
    expect(hittaKasse('familj')).toEqual({
      id: 'familj',
      namn: 'Familjekassen',
      prisOre: 69900,
      portioner: 4,
    });
  });

  test('en okänd kasse ger OKAND_KASSE', () => {
    expect(() => hittaKasse('finns-inte')).toThrow(fel('OKAND_KASSE'));
  });
});

describe('pris: antal kassar', () => {
  const vego = hittaKasse('vego');

  test('1 och 3 kassar går bra', () => {
    expect(delsumma(vego, 1)).toBe(54900);
    expect(delsumma(vego, 3)).toBe(164700);
  });

  test.each([0, 4, -1, 1.5])('%s kassar ger OGILTIGT_ANTAL', (antal) => {
    expect(() => delsumma(vego, antal)).toThrow(fel('OGILTIGT_ANTAL'));
  });
});

describe('pris: rabatt', () => {
  test('0 och 100 procent går bra', () => {
    expect(rabatt(54900, 0)).toBe(0);
    expect(rabatt(54900, 100)).toBe(54900);
  });

  test.each([-1, 101])('%s procent ger OGILTIG_RABATT', (procent) => {
    expect(() => rabatt(54900, procent)).toThrow(fel('OGILTIG_RABATT'));
  });
});

describe('pris: frakt', () => {
  test('exakt 800 kr och mer ger fri frakt', () => {
    expect(frakt(80000)).toBe(0);
    expect(frakt(80001)).toBe(0);
  });
});

describe('pris: summera', () => {
  test('en vegokasse utan rabatt: frakt läggs på', () => {
    expect(summera(hittaKasse('vego'), 1, 0)).toEqual({
      delsummaOre: 54900,
      rabattOre: 0,
      fraktOre: 5900,
      attBetalaOre: 60800,
      momsOre: 6514,
    });
  });

  test('frakten räknas på summan efter rabatt', () => {
    // 109 800 minus 30 % = 76 860, under 800 kr, så frakt betalas.
    expect(summera(hittaKasse('vego'), 2, 30)).toEqual({
      delsummaOre: 109800,
      rabattOre: 32940,
      fraktOre: 5900,
      attBetalaOre: 82760,
      momsOre: 8867,
    });
  });

  test('två familjekassar med 10 % rabatt får fri frakt', () => {
    expect(summera(hittaKasse('familj'), 2, 10)).toEqual({
      delsummaOre: 139800,
      rabattOre: 13980,
      fraktOre: 0,
      attBetalaOre: 125820,
      momsOre: 13481,
    });
  });
});
