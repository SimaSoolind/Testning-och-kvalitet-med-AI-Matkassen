import { describe, expect, test } from 'vitest';

import { Kundregister, etikett } from '../../src/kunder';

describe('kunder', () => {
  test('en ny kund får ett kundnummer', () => {
    const register = new Kundregister();
    const kund = register.registrera({
      namn: 'Anna Svensson',
      epost: 'anna@example.com',
      postnummer: '11455',
    });
    expect(kund.id).toBe('k-1001');
  });

  test('etiketten visar initial, efternamn och postnummer', () => {
    const register = new Kundregister();
    const kund = register.registrera({
      namn: 'Anna Svensson',
      epost: 'anna@example.com',
      postnummer: '11455',
    });
    expect(etikett(kund)).toBe('A. SVENSSON, 11455');
  });
});
