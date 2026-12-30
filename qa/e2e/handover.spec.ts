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

const tab = (page: Page, name: string) => page.getByRole('tab', { name });
const panel = (page: Page) => page.getByRole('tabpanel');
const urgent = (page: Page) => panel(page).locator('li.card');
const morning = (page: Page) => page.getByRole('combobox', { name: 'Morning' });

async function chooseMorning(page: Page, name: string) {
  await morning(page).click();
  await page.getByRole('option', { name }).click();
}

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
  await expect(tab(page, 'Act now')).toBeVisible();
  await expect(page.getByRole('status')).toBeHidden();
});

test('opens on what to act on first on 30 May', async ({ page }) => {
  await openPage(page);
  await expect(tab(page, 'Act now 5')).toHaveAttribute('aria-selected', 'true');
  await expect(urgent(page)).toHaveCount(5);
  await expect(panel(page)).toContainText('Rooms 204, 207, 210, 211');
  await expect(panel(page)).toContainText('The 48-hour deadline has passed');
  await save(page, '02-act-now', true);
});

test('opens the original notes in a modal, in their own language', async ({ page }) => {
  await openPage(page);
  const deposit = urgent(page).filter({ hasText: 'Room 309' }).getByRole('button');
  await deposit.click();
  await expect(page.getByRole('dialog', { name: '3 original notes' })).toBeVisible();
  await save(page, '03-original-notes');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(deposit).toBeFocused();

  await urgent(page).filter({ hasText: 'Room 208' }).getByRole('button').click();
  await expect(page.getByRole('dialog').getByRole('blockquote')).toContainText('保险箱打不开了');
  await save(page, '04-original-note-in-chinese');
  await page.mouse.click(10, 10);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('filters, pages and changes tabs without calling the API again', async ({ page }) => {
  const requested = await openPage(page);
  await tab(page, 'Pending 10').click();
  await expect(panel(page)).toContainText('They were not followed.');
  await save(page, '05-pending', true);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(panel(page)).toContainText('Page 2 of 2');
  await page.getByRole('button', { name: /^New tonight/ }).click();
  await expect(panel(page).getByRole('row')).toHaveCount(3);
  await page.getByRole('button', { name: /^All/ }).click();

  await page.getByLabel('Search').fill('309');
  await expect(panel(page)).toContainText('1 of 10 match here.');
  await expect(panel(page)).toContainText('J. Suthar');
  await save(page, '06-search');
  await page.getByRole('button', { name: 'Act now (1)' }).click();
  await expect(urgent(page)).toHaveCount(5);

  await tab(page, 'FYI 6').click();
  await page.getByLabel('Search').fill('');
  await expect(panel(page).getByRole('row')).toHaveCount(7);
  await save(page, '07-fyi', true);
  expect(requested).toEqual(['2026-05-30']);
});

test('lists what is not shown, and why', async ({ page }) => {
  await openPage(page);
  await tab(page, 'Not shown').click();
  await expect(panel(page).getByRole('heading', { name: /Routine, closed/ })).toBeVisible();
  await expect(panel(page)).toContainText('Guest lost keycard.');
  await save(page, '08-not-shown', true);
});

test('loads another morning once and remembers it', async ({ page }) => {
  const requested = await openPage(page);
  await expect(urgent(page)).toHaveCount(5);
  await morning(page).click();
  await expect(page.getByRole('option')).toHaveCount(5);
  await save(page, '09-choose-morning');
  await page.getByRole('option', { name: 'Fri, 29 May 2026' }).click();
  await expect(tab(page, 'FYI 1')).toBeVisible();
  await page.mouse.move(0, 0);
  await save(page, '10-morning-29-may', true);

  await chooseMorning(page, 'Sat, 30 May 2026');
  await expect(tab(page, 'FYI 6')).toBeVisible();
  expect(requested).toEqual(['2026-05-30', '2026-05-29']);
});

test('works with the keyboard alone', async ({ page }) => {
  await openPage(page);
  await tab(page, 'Act now').focus();
  await page.keyboard.press('ArrowRight');
  await expect(tab(page, 'Pending')).toBeFocused();
  await expect(tab(page, 'Pending')).toHaveAttribute('aria-selected', 'true');
  await morning(page).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  await expect(morning(page)).toHaveText('Fri, 29 May 2026');
  await expect(page.getByRole('listbox')).toHaveCount(0);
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
  await expect(tab(page, 'Act now')).toHaveCount(0);
  await save(page, '11-failure');

  isBroken = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(tab(page, 'Act now')).toBeVisible();
});

test('shows HTML in a note as plain text', async ({ page }) => {
  const markup = '<img src=x onerror="document.title=\'hacked\'"><b>Deposit paid</b>';
  await openPage(page, async (route) => {
    const handover = recorded(morningOf(route));
    handover.sources['log-2026-05-28-10'].text = markup;
    await route.fulfill({ json: handover });
  });
  await urgent(page).filter({ hasText: 'Room 208' }).getByRole('button').click();
  await expect(page.getByRole('dialog').getByRole('blockquote')).toHaveText(markup);
  await expect(page).not.toHaveTitle('hacked');
  await save(page, '12-html-as-text');
});

test('fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openPage(page);
  for (const name of ['Pending', 'FYI', 'Not shown', 'Act now']) {
    await tab(page, name).click();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, name).toBe(0);
  }
  await save(page, '13-phone');
  await urgent(page).first().getByRole('button').click();
  await expect(page.getByRole('dialog')).toBeInViewport({ ratio: 1 });
  await save(page, '14-phone-original-notes');
});
