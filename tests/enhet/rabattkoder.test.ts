import { describe, expect, test } from 'vitest';

import { rabattprocent } from '../../src/rabattkoder';

// Flyttat ner från e2e (tests/e2e/bestall.spec.ts och tests/e2e/pris.spec.ts).
// Facit kommer ur krav/user-stories.md och openapi.yaml, inte ur koden.

// Onsdag 4 november 2026, ett vanligt datum utan utgångna koder i vägen
const nu = new Date('2026-11-04T10:00:00Z');

describe('rabattkoder', () => {
  // openapi.yaml rad 96–97: en kod som inte finns ger 400 med felkoden OKAND_RABATTKOD
  test('en rabattkod som inte finns ger OKAND_RABATTKOD', () => {
    expect(() => rabattprocent('GRATIS', 0, nu)).toThrow(
      expect.objectContaining({ kod: 'OKAND_RABATTKOD', status: 400 }),
    );
  });

  // US-2 punkt 2 och 3: VALKOMMEN20 ger 20 procent på kundens första beställning
  test('VALKOMMEN20 ger 20 procent på första beställningen', () => {
    expect(rabattprocent('VALKOMMEN20', 0, nu)).toBe(20);
  });
});
