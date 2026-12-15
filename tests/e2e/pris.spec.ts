import { expect, test } from '@playwright/test';

import { bestall, kvittorad } from './hjalp';

test('rabattkoden VALKOMMEN20 ger 20 procent', async ({ page }) => {
  await bestall(page, { kasse: 'vego', antal: 1, rabattkod: 'VALKOMMEN20' });
  await expect(kvittorad(page, 'rabatt')).toHaveText('109,80 kr');
  await expect(kvittorad(page, 'attBetala')).toHaveText('498,20 kr');
});
