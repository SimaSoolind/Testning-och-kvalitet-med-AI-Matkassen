import { expect, type Page } from '@playwright/test';

export type Ifyllnad = {
  namn?: string;
  epost?: string;
  postnummer?: string;
  kasse?: 'snabb' | 'vego' | 'familj';
  antal?: number;
  rabattkod?: string;
};

let lopnummer = 0;

/** En e-postadress som ingen annan test har använt. */
export function nyEpost(): string {
  lopnummer += 1;
  return `kund-${Date.now()}-${lopnummer}@example.com`;
}

/** Öppnar sidan, fyller i formuläret och trycker på Beställ. */
export async function bestall(page: Page, ifyllnad: Ifyllnad = {}): Promise<void> {
  await page.goto('/');
  await expect(page.getByLabel('Leveransvecka').locator('option')).not.toHaveCount(0);

  await page.getByLabel('Namn').fill(ifyllnad.namn ?? 'Anna Svensson');
  await page.getByLabel('E-post').fill(ifyllnad.epost ?? nyEpost());
  await page.getByLabel('Postnummer').fill(ifyllnad.postnummer ?? '11455');
  await page.getByLabel('Kasse').selectOption(ifyllnad.kasse ?? 'vego');
  await page.getByLabel('Antal').fill(String(ifyllnad.antal ?? 1));
  if (ifyllnad.rabattkod) await page.getByLabel('Rabattkod').fill(ifyllnad.rabattkod);

  await page.getByRole('button', { name: 'Beställ' }).click();
}

/** Värdet på en rad i kvittot, till exempel kvittorad(page, 'attBetala'). */
export function kvittorad(page: Page, falt: string) {
  return page.locator(`#kvitto [data-falt="${falt}"]`);
}
