import { expect, test } from '@playwright/test';

import { bestall, kvittorad } from './hjalp';

test('en kund kan beställa en kasse och får ett kvitto', async ({ page }) => {
  await bestall(page);
  await expect(page.getByRole('heading', { name: 'Tack för din beställning' })).toBeVisible();
  await expect(kvittorad(page, 'status')).toHaveText('Betald');
});

test('en beställning går att avboka', async ({ page }) => {
  await bestall(page);
  await page.getByRole('button', { name: 'Avboka' }).click();
  await expect(kvittorad(page, 'status')).toHaveText('Avbokad');
});

test('en felaktig e-postadress ger ett felmeddelande', async ({ page }) => {
  await bestall(page, { epost: 'anna.example.com' });
  await expect(page.getByRole('alert')).toHaveText('E-postadressen ser inte ut att stämma.');
});

test('ett postnummer utanför leveransområdet ger ett felmeddelande', async ({ page }) => {
  await bestall(page, { postnummer: '90325' });
  await expect(page.getByRole('alert')).toHaveText('Vi levererar tyvärr inte till det postnumret.');
});

test('fyra kassar går inte att beställa', async ({ page }) => {
  await bestall(page, { antal: 4 });
  await expect(page.getByRole('alert')).toHaveText('Du kan beställa mellan 1 och 3 kassar.');
});

test('en rabattkod som inte finns ger ett felmeddelande', async ({ page }) => {
  await bestall(page, { rabattkod: 'GRATIS' });
  await expect(page.getByRole('alert')).toHaveText('Rabattkoden finns inte.');
});
