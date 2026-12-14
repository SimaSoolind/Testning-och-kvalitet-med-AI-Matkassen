import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { startaTestserver, type Testserver } from './hjalp';

// Kontraktstester: facit kommer ur openapi.yaml, inte ur koden.

describe('kontrakt: POST /kunder och GET /kunder/{id}', () => {
  let server: Testserver;

  beforeAll(async () => {
    server = await startaTestserver();
  });

  afterAll(async () => {
    await server.stang();
  });

  // openapi.yaml rad 45–49: 201, kunden är skapad och svaret är en Kund med id
  test('POST /kunder svarar 201 när uppgifterna är giltiga', async () => {
    const { status, svar } = await server.anropa('POST', '/kunder', {
      namn: 'Anna Svensson',
      epost: 'anna@example.com',
      postnummer: '11455',
    });
    expect(status).toBe(201);
    expect(svar.id).toMatch(/^k-\d+$/);
  });

  // openapi.yaml rad 50–53: 400 med felkoderna NAMN_SAKNAS, OGILTIG_EPOST,
  // OGILTIGT_POSTNUMMER och UTANFOR_LEVERANSOMRADE
  test.each([
    { felkod: 'NAMN_SAKNAS', namn: '', epost: 'tom@example.com', postnummer: '11455' },
    { felkod: 'OGILTIG_EPOST', namn: 'Bo Lind', epost: 'bo.example.com', postnummer: '11455' },
    { felkod: 'OGILTIGT_POSTNUMMER', namn: 'Bo Lind', epost: 'bo@example.com', postnummer: '1145' },
    { felkod: 'UTANFOR_LEVERANSOMRADE', namn: 'Bo Lind', epost: 'bo@example.com', postnummer: '20000' },
  ])('POST /kunder svarar 400 med $felkod', async ({ felkod, namn, epost, postnummer }) => {
    const { status, svar } = await server.anropa('POST', '/kunder', { namn, epost, postnummer });
    expect(status).toBe(400);
    expect(svar.fel).toBe(felkod);
  });

  // openapi.yaml rad 57–58: 409 när e-postadressen redan hör till en kund, felkod EPOST_FINNS
  test('POST /kunder svarar 409 när e-postadressen redan finns', async () => {
    const kund = { namn: 'Cia Berg', epost: 'cia@example.com', postnummer: '11455' };
    await server.anropa('POST', '/kunder', kund);
    const { status, svar } = await server.anropa('POST', '/kunder', kund);
    expect(status).toBe(409);
    expect(svar.fel).toBe('EPOST_FINNS');
  });

  // openapi.yaml rad 69–73: 200, svaret är kunden
  test('GET /kunder/{id} svarar 200 för en kund som finns', async () => {
    const skapad = await server.anropa('POST', '/kunder', {
      namn: 'Dan Ek',
      epost: 'dan@example.com',
      postnummer: '12630',
    });
    const { status, svar } = await server.anropa('GET', `/kunder/${skapad.svar.id}`);
    expect(status).toBe(200);
    expect(svar.id).toBe(skapad.svar.id);
  });

  // openapi.yaml rad 74–75: 404 när kunden inte finns, felkod KUND_SAKNAS
  test('GET /kunder/{id} svarar 404 för en kund som inte finns', async () => {
    const { status, svar } = await server.anropa('GET', '/kunder/k-9999');
    expect(status).toBe(404);
    expect(svar.fel).toBe('KUND_SAKNAS');
  });
});
