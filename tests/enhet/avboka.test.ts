import { describe, expect, test, vi } from 'vitest';

import { Bestallningar } from '../../src/bestallningar';
import { Kundregister } from '../../src/kunder';

// Flyttat ner från e2e (tests/e2e/bestall.spec.ts, "en beställning går att avboka").
// Facit kommer ur krav/user-stories.md, US-4 punkt 1.

describe('avboka', () => {
  test('en betald beställning före bryttiden blir AVBOKAD och beloppet återbetalas', async () => {
    // Ett kundregister med en kund
    const kunder = new Kundregister();
    const kund = kunder.registrera({ namn: 'Anna Svensson', epost: 'anna@example.com', postnummer: '11455' });

    // Låtsasbetaltjänst, så att vi ser om återbetalningen görs
    const betaltjanst = {
      debitera: vi.fn().mockResolvedValue({ referens: 'bet-1' }),
      aterbetala: vi.fn().mockResolvedValue(undefined),
    };

    // Låtsasavisering, så att inget skickas på riktigt
    const aviserare = { skicka: vi.fn().mockResolvedValue(undefined) };

    const bestallningar = new Bestallningar(kunder, betaltjanst, aviserare);

    // Onsdag 4 november 2026, före bryttiden för vecka 46
    const nu = new Date('2026-11-04T10:00:00Z');

    const bestallning = await bestallningar.lagg({ kundId: kund.id, kasse: 'vego', antal: 1, vecka: '2026-W46' }, nu);
    const avbokad = await bestallningar.avboka(bestallning.id, nu);

    // US-4 punkt 1: status AVBOKAD
    expect(avbokad.status).toBe('AVBOKAD');
    // US-4 punkt 1: beloppet återbetalas, en gång, för rätt betalning
    expect(betaltjanst.aterbetala).toHaveBeenCalledTimes(1);
    expect(betaltjanst.aterbetala).toHaveBeenCalledWith('bet-1');
  });
});
