import { describe, expect, test, vi } from 'vitest';

import { Bestallningar } from '../../src/bestallningar';
import { Kundregister } from '../../src/kunder';

// Återskapar incidenten natten till måndag 9 november 2026.
// Kunden k-2764 beställde vecka 46 kl. 00:11 svensk tid (23:11 UTC).
// Plocklistan hade skickats till köket kl. 00:00 svensk tid (23:00 UTC).
// Källor: incident/api.jsonl rad 146, incident/order.jsonl rad 121-132.

describe('incidenten med k-2764', () => {
  test('beställning till vecka 46 kl. 00:11 svensk tid avvisas och kunden debiteras inte', async () => {
    // Ett kundregister med en kund som står för k-2764
    const kunder = new Kundregister();
    const kund = kunder.registrera({ namn: 'Kund Incident', epost: 'k2764@exempel.se', postnummer: '11455' });

    // Låtsasbetaltjänst, så att vi ser om någon debitering görs
    const betaltjanst = {
      debitera: vi.fn().mockResolvedValue({ referens: 'bet-30599' }),
      aterbetala: vi.fn(),
    };

    // Låtsasavisering, så att vi ser om en bekräftelse skickas
    const aviserare = { skicka: vi.fn().mockResolvedValue(undefined) };

    const bestallningar = new Bestallningar(kunder, betaltjanst, aviserare);

    // Klockan när k-2764 beställde, enligt incident/api.jsonl rad 146
    const nar = new Date('2026-11-08T23:11:09.000Z');

    // Samma beställning som b-7460: en Snabbkasse till vecka 46
    const beställning = bestallningar.lagg({ kundId: kund.id, kasse: 'snabb', antal: 1, vecka: '2026-W46' }, nar);

    await expect(beställning).rejects.toMatchObject({ kod: 'BRYTTID_PASSERAD', status: 409 });
    expect(betaltjanst.debitera).not.toHaveBeenCalled();
    expect(aviserare.skicka).not.toHaveBeenCalled();
    expect(bestallningar.plocklista('2026-W46')).toHaveLength(0);
  });
});
