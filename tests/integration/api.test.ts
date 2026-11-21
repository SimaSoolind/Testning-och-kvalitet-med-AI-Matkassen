import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { startaTestserver, type Testserver } from './hjalp';

// Onsdag 4 november 2026. Vecka 46 går fortfarande att beställa till.
const klocka = () => new Date('2026-11-04T10:00:00Z');

describe('API', () => {
  let server: Testserver;

  beforeAll(async () => {
    server = await startaTestserver({ klocka });
  });

  afterAll(async () => {
    await server.stang();
  });

  test('GET /kassar listar de tre kassarna', async () => {
    const { status, svar } = await server.anropa('GET', '/kassar');
    expect(status).toBe(200);
    expect(svar).toHaveLength(3);
  });

  test('POST /kunder skapar en kund', async () => {
    const { status, svar } = await server.anropa('POST', '/kunder', {
      namn: 'Anna Svensson',
      epost: 'anna@example.com',
      postnummer: '11455',
    });
    expect(status).toBe(201);
    expect(svar.id).toMatch(/^k-\d+$/);
  });

  test('POST /bestallningar skapar en betald beställning', async () => {
    const kund = await server.anropa('POST', '/kunder', {
      namn: 'Bo Lind',
      epost: 'bo@example.com',
      postnummer: '12630',
    });
    const { status, svar } = await server.anropa('POST', '/bestallningar', {
      kundId: kund.svar.id,
      kasse: 'vego',
      antal: 2,
      vecka: '2026-W46',
    });
    expect(status).toBe(201);
    expect(svar.status).toBe('BETALD');
    expect(svar.attBetalaOre).toBe(109800);
  });

  test('GET /bestallningar/{id} svarar 404 för en beställning som inte finns', async () => {
    const { status, svar } = await server.anropa('GET', '/bestallningar/b-9999');
    expect(status).toBe(404);
    expect(svar.fel).toBe('BESTALLNING_SAKNAS');
  });
});
