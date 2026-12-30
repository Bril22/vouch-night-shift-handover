import { readFileSync } from 'node:fs';
import { type Page, type Route, expect, test } from '@playwright/test';

const recorded = (morning: string) =>
  JSON.parse(readFileSync(new URL(`../responses/${morning}.json`, import.meta.url), 'utf8'));

const morningOf = (route: Route): string => route.request().postDataJSON().morningDate;
const replay = (route: Route) => route.fulfill({ json: recorded(morningOf(route)) });

async function openPage(page: Page, answer: (route: Route) => Promise<void> = replay) {
  const requested: string[] = [];
  await page.route('**/handover', async (route) => {
    requested.push(morningOf(route));
    await answer(route);
  });
  await page.goto('/');
  return requested;
}

const save = (page: Page, name: string, fullPage = false) =>
  page.screenshot({ path: `screenshots/${name}.png`, fullPage, animations: 'disabled' });

const actNow = (page: Page) => page.getByRole('region', { name: 'Act now' });
const urgent = (page: Page) => actNow(page).locator('li.card');
const others = (page: Page) => page.getByRole('region', { name: 'Pending and FYI' });

test('shows that a handover is loading', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await openPage(page, async (route) => {
    await held;
    await replay(route);
  });
  await expect(page.getByRole('status')).toBeVisible();
  await save(page, '01-loading');
  release();
  await expect(actNow(page)).toBeVisible();
  await expect(page.getByRole('status')).toBeHidden();
});

test('puts what to act on first on 30 May', async ({ page }) => {
  await openPage(page);
  await expect(urgent(page)).toHaveCount(5);
  await expect(actNow(page)).toContainText('Rooms 204, 207, 210, 211');
  await expect(actNow(page)).toContainText('The 48-hour deadline has passed');
  await expect(others(page)).toContainText('They were not followed.');
  await save(page, '02-morning-30-may', true);
});

test('opens the original note behind an item, in its own language', async ({ page }) => {
  await openPage(page);
  const safe = urgent(page).filter({ hasText: 'Room 208' });
  await safe.getByText('Show original note').click();
  await expect(safe.getByRole('blockquote')).toContainText('保险箱打不开了');
  await expect(safe).toContainText('so it can mean 28 May or 29 May');
  await safe.scrollIntoViewIfNeeded();
  await save(page, '03-original-note');
});

test('filters and pages without calling the API again', async ({ page }) => {
  const requested = await openPage(page);
  await others(page).getByRole('button', { name: 'Next' }).click();
  await expect(others(page)).toContainText('Page 2 of 3');
  await others(page).scrollIntoViewIfNeeded();
  await save(page, '04-second-page');

  await page.getByLabel('Search').fill('309');
  await expect(others(page)).toContainText('1 of 16 match');
  await expect(others(page)).toContainText('J. Suthar');
  await expect(urgent(page)).toHaveCount(5);
  await save(page, '05-search');
  expect(requested).toEqual(['2026-05-30']);
});

test('loads another morning once and remembers it', async ({ page }) => {
  const requested = await openPage(page);
  await expect(actNow(page)).toBeVisible();
  await page.getByLabel('Morning').selectOption('2026-05-29');
  await expect(others(page)).toContainText('Newly resolved');
  await save(page, '06-morning-29-may', true);

  await page.getByLabel('Morning').selectOption('2026-05-30');
  await expect(actNow(page)).toContainText('Room 112');
  expect(requested).toEqual(['2026-05-30', '2026-05-29']);
});

test('shows a failure as a failure, and recovers on retry', async ({ page }) => {
  let isBroken = true;
  await openPage(page, (route) =>
    isBroken
      ? route.fulfill({
          status: 502,
          json: {
            requestId: 'e2e-request',
            error: {
              code: 'GENERATION_FAILED',
              message: 'The handover could not be generated. This is not an all clear. Try again.',
            },
          },
        })
      : replay(route),
  );
  await expect(page.getByRole('alert').filter({ hasText: 'not an all clear' })).toBeVisible();
  await expect(actNow(page)).toBeHidden();
  await save(page, '07-failure');

  isBroken = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(actNow(page)).toBeVisible();
});

test('shows HTML in a note as plain text', async ({ page }) => {
  const markup = '<img src=x onerror="document.title=\'hacked\'"><b>Deposit paid</b>';
  await openPage(page, async (route) => {
    const handover = recorded(morningOf(route));
    handover.sources['log-2026-05-28-10'].text = markup;
    await route.fulfill({ json: handover });
  });
  const safe = urgent(page).filter({ hasText: 'Room 208' });
  await safe.getByText('Show original note').click();
  await expect(safe.getByRole('blockquote')).toHaveText(markup);
  await expect(page).not.toHaveTitle('hacked');
  await safe.scrollIntoViewIfNeeded();
  await save(page, '08-html-as-text');
});

test('fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openPage(page);
  await expect(actNow(page)).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  await save(page, '09-phone');
});
