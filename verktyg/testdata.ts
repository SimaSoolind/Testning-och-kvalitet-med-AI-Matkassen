import { fakerSV as faker } from '@faker-js/faker';

// Syntetisk testdata för Matkassen (föreläsning D3-F3).
// Alla personer är påhittade. Ingen rad kommer från prod-utdrag/ eller från en riktig kund.

// Allergier som kunden kan ange (US-3 punkt 5). De hör bara till påhittade personer.
const ALLERGIER = ['gluten', 'laktos', 'nötter', 'ägg', 'fisk', 'selleri'];

// Namn med å, ä och ö, för kantfallet med svenska bokstäver
const FORNAMN_MED_AAO = ['Åsa', 'Örjan', 'Märta', 'Göran', 'Åke', 'Märit'];
const EFTERNAMN_MED_AAO = ['Öberg', 'Åkesson', 'Ström', 'Bäckström', 'Sjögren', 'Lövgren'];

export type Testkund = {
  namn: string;
  epost: string;
  postnummer: string;
  allergier: string[];
  kantfall: string;
};

export type Testbestallning = {
  kund: number;
  kasse: 'snabb' | 'vego' | 'familj';
  antal: number;
};

/** En vanlig kund: förnamn och efternamn, postnummer i leveransområdet. */
function vanligKund(nummer: number): Testkund {
  // Fördelning: ungefär 15 procent av kunderna anger en allergi
  let allergier: string[] = [];
  if (faker.datatype.boolean(0.15)) {
    allergier = [faker.helpers.arrayElement(ALLERGIER)];
  }
  return {
    namn: `${faker.person.firstName()} ${faker.person.lastName()}`,
    // example.com är reserverad för exempel, så ingen riktig brevlåda kan träffas
    epost: `kund${nummer}@example.com`,
    // Leveransområdet är postnummer som börjar på 10 till 19 (US-3 punkt 3)
    postnummer: `${faker.number.int({ min: 10, max: 19 })}${faker.string.numeric(3)}`,
    allergier,
    kantfall: '',
  };
}

// Kantfallen kommer ur verksamhetens svar i docs/teststrategi.md, del 4,
// och ur riskerna R9 och R10 i samma fil.
const KANTFALL: Array<(kund: Testkund) => Testkund> = [
  // R9: de flesta skriver postnumret med mellanslag, till exempel 114 55
  (kund) => ({
    ...kund,
    postnummer: `${kund.postnummer.slice(0, 3)} ${kund.postnummer.slice(3)}`,
    kantfall: 'postnummer med mellanslag',
  }),
  // R10: verksamheten säger att det finns kunder med ett enda namn
  (kund) => ({ ...kund, namn: faker.person.firstName(), kantfall: 'ett enda namn' }),
  // R10: dubbelnamn och efternamn i flera delar
  (kund) => ({
    ...kund,
    namn: `${faker.person.firstName()}-${faker.person.firstName()} von ${faker.person.lastName()}`,
    kantfall: 'dubbelnamn och efternamn i flera delar',
  }),
  // Svenska bokstäver i början av både förnamn och efternamn
  (kund) => ({
    ...kund,
    namn: `${faker.helpers.arrayElement(FORNAMN_MED_AAO)} ${faker.helpers.arrayElement(EFTERNAMN_MED_AAO)}`,
    kantfall: 'å, ä och ö',
  }),
  // US-3 punkt 4: samma e-postadress ska kännas igen oavsett stora bokstäver
  (kund) => ({ ...kund, epost: kund.epost.toUpperCase(), kantfall: 'e-post med stora bokstäver' }),
  // US-3 punkt 5: en kund kan ange flera allergier
  (kund) => ({ ...kund, allergier: [...ALLERGIER], kantfall: 'alla allergier' }),
  // US-3 punkt 3: lägsta postnumret i leveransområdet
  (kund) => ({ ...kund, postnummer: '10000', kantfall: 'lägsta postnumret i området' }),
  // US-3 punkt 3: högsta postnumret i leveransområdet
  (kund) => ({ ...kund, postnummer: '19999', kantfall: 'högsta postnumret i området' }),
];

/** Skapar kunder och beställningar. Samma antal och seed ger alltid samma data. */
export function generera(antal: number, seed: number) {
  // Seed: efter den här raden ger faker samma värden varje körning
  faker.seed(seed);

  const kunder: Testkund[] = [];
  for (let plats = 0; plats < antal; plats++) {
    const nummer = plats + 1;
    const kund = vanligKund(nummer);
    // Var tolfte kund blir ett kantfall. Det ger drygt 8 procent.
    if (nummer % 12 === 0) {
      const kantfall = KANTFALL[(nummer / 12 - 1) % KANTFALL.length];
      kunder.push(kantfall(kund));
    } else {
      kunder.push(kund);
    }
  }

  const bestallningar: Testbestallning[] = [];
  for (let plats = 0; plats < antal * 2; plats++) {
    bestallningar.push({
      // Relation: varje beställning pekar på en kund som finns
      kund: faker.number.int({ min: 0, max: antal - 1 }),
      // Fördelning: hälften av beställningarna är snabbkassar
      kasse: faker.helpers.weightedArrayElement([
        { weight: 5, value: 'snabb' as const },
        { weight: 3, value: 'vego' as const },
        { weight: 2, value: 'familj' as const },
      ]),
      // Fördelning: två kassar är nästan lika vanligt som en
      antal: faker.helpers.weightedArrayElement([
        { weight: 5, value: 1 },
        { weight: 4, value: 2 },
        { weight: 1, value: 3 },
      ]),
    });
  }

  return { seed, kunder, bestallningar };
}
