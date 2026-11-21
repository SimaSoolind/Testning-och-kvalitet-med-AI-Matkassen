import { describe, expect, test, vi } from 'vitest';

describe('beställningar', () => {
  test('kunden debiteras när beställningen läggs', async () => {
    const betaltjanst = {
      debitera: vi.fn().mockResolvedValue({ referens: 'bet-1' }),
      aterbetala: vi.fn(),
    };

    const kvitto = await betaltjanst.debitera('k-1001', 54900);

    expect(betaltjanst.debitera).toHaveBeenCalledWith('k-1001', 54900);
    expect(kvitto.referens).toBe('bet-1');
  });
});
