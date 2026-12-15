import { describe, expect, test } from 'vitest';

import { etikett, type Kund } from '../../src/kunder';

// Facit ur Simas beslut i docs/teststrategi.md, del 4: en kund med ett enda namn
// får hela namnet med stora bokstäver, komma och postnummer.
// Samma svar som verksamheten gav i föreläsning D3-F3.

/** En kund med bara de fält som etiketten använder. */
function kundMedNamn(namn: string, postnummer: string): Kund {
  return { id: 'k-1001', namn, epost: 'kund@example.com', postnummer, allergier: [] };
}

describe('etikett för en kund med ett enda namn', () => {
  test('Göran med postnummer 19499 får etiketten GÖRAN, 19499', () => {
    expect(etikett(kundMedNamn('Göran', '19499'))).toBe('GÖRAN, 19499');
  });

  // US-3 punkt 6: kunder med förnamn och efternamn får samma etikett som förut
  test('Anna Svensson får fortfarande A. SVENSSON, 11455', () => {
    expect(etikett(kundMedNamn('Anna Svensson', '11455'))).toBe('A. SVENSSON, 11455');
  });
});
