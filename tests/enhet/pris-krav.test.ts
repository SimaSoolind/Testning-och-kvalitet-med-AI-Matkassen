import { describe, expect, test } from 'vitest';

import { frakt, momsDel } from '../../src/pris';

// Facit kommer ur krav/user-stories.md och verksamhetens svar, inte ur koden.
// Testfallen står i docs/teststrategi.md, del 2.

describe('moms enligt kravet (risk R1)', () => {
  test.each([
    // TF-1.1: US-2 punkt 6 och 7, verksamheten: moms = belopp × 12 / 112. 60800 × 12 / 112 = 6514,3, avrundat 6514
    { testfall: 'TF-1.1', attBetalaOre: 60800, forvantadMomsOre: 6514 },
    // TF-1.2: US-2 punkt 6 och 7, verksamheten: moms = belopp × 12 / 112. 45900 × 12 / 112 = 4917,9, avrundat 4918
    { testfall: 'TF-1.2', attBetalaOre: 45900, forvantadMomsOre: 4918 },
  ])('$testfall: momsen på $attBetalaOre öre är $forvantadMomsOre öre', ({ attBetalaOre, forvantadMomsOre }) => {
    expect(momsDel(attBetalaOre)).toBe(forvantadMomsOre);
  });
});

describe('frakt enligt kravet (risk R3)', () => {
  test.each([
    // TF-3.1: US-2 punkt 5, under 800 kr kostar frakten 59 kr
    { testfall: 'TF-3.1', summaEfterRabattOre: 79999, forvantadFraktOre: 5900 },
    // TF-3.2: US-2 punkt 5, "800 kr eller mer" ger fri frakt, alltså även exakt 800 kr
    { testfall: 'TF-3.2', summaEfterRabattOre: 80000, forvantadFraktOre: 0 },
    // TF-3.3: US-2 punkt 5, över 800 kr ger fri frakt
    { testfall: 'TF-3.3', summaEfterRabattOre: 80001, forvantadFraktOre: 0 },
  ])('$testfall: frakten på $summaEfterRabattOre öre är $forvantadFraktOre öre', ({ summaEfterRabattOre, forvantadFraktOre }) => {
    expect(frakt(summaEfterRabattOre)).toBe(forvantadFraktOre);
  });
});
