import { describe, expect, test } from 'vitest';

import { Kundregister, etikett } from '../../src/kunder';
import { hittaKasse, summera } from '../../src/pris';
import { generera } from '../../verktyg/testdata';

// Testet skapar sin data själv, med samma seed varje gång (föreläsning D3-F3).
const data = generera(200, 42);

describe('200 syntetiska kunder', () => {
  // US-3 punkt 1, 2 och 6. Verksamheten: postnummer med mellanslag ska godtas.
  // Facit går inte att räkna för hand för 200 kunder. Testet kontrollerar det som ska gälla för alla:
  // kunden får ett kundnummer, och etiketten börjar med stor bokstav och slutar med fem siffror.
  test.each(data.kunder.map((kund, plats) => ({ rad: plats + 1, ...kund })))(
    'rad $rad: $namn, $postnummer $kantfall',
    (kund) => {
      // Varje rad får ett eget register, så att raderna inte påverkar varandra
      const sparad = new Kundregister().registrera(kund);
      expect(sparad.id).toMatch(/^k-\d+$/);
      expect(etikett(sparad)).toMatch(/^\p{Lu}.*, \d{5}$/u);
    },
  );
});

describe('400 syntetiska beställningar', () => {
  // Relationen i generatorn: varje beställning pekar på en kund som finns
  test('varje beställning pekar på en kund som finns', () => {
    for (const bestallning of data.bestallningar) {
      expect(data.kunder[bestallning.kund]).toBeDefined();
    }
  });

  // US-2 punkt 5: 800 kr eller mer ger fri frakt
  test('ingen beställning på 800 kr eller mer betalar frakt', () => {
    for (const bestallning of data.bestallningar) {
      const kvitto = summera(hittaKasse(bestallning.kasse), bestallning.antal, 0);
      if (kvitto.delsummaOre >= 80000) {
        expect(kvitto.fraktOre).toBe(0);
      }
    }
  });
});
