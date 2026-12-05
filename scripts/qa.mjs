// Replays the manual QA checklist against `npm run preview`.
// Needs playwright-core (not a production dependency) and Google Chrome:
//   npm install --no-save playwright-core && node scripts/qa.mjs
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const base = 'http://127.0.0.1:4173/75-hard-app/';
const shots = '/tmp/75hard-qa';
mkdirSync(shots, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await context.newPage();
const problems = [];
page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') problems.push(`console: ${message.text()}`);
});

const shot = (name) => page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });

function isoShift(days) {
  return page.evaluate((offset) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, days);
}

try {
  await page.goto(base);
  await page.getByRole('button', { name: 'Set up my challenge' }).click();
  await page.getByLabel('Your name').fill('Sam Rivera');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Diet', { exact: true }).fill('Home meals, no added sugar');
  await page.getByLabel(/Foods to avoid/).fill('Peanuts');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Dumbbells', exact: true }).click();
  await page.getByLabel('Dumbbell weight').fill('20');
  await page.getByRole('button', { name: 'Add weight' }).click();
  await page.getByText('20 lb').waitFor();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('radio', { name: /Intermediate/ }).click();
  await page.getByLabel(/Injuries or limits/).fill('sore left knee');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Feel stronger', exact: true }).click();
  await page.getByRole('group', { name: 'Workouts you like' }).getByRole('button', { name: 'Strength' }).click();
  await page.getByRole('group', { name: 'Workouts to skip' }).getByRole('button', { name: 'Running' }).click();
  await page.getByRole('button', { name: /Morning/ }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Steps', exact: true }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Go to Day 1' }).click();
  await page.getByRole('heading', { name: /Sam/ }).waitFor();
  await shot('01-today-empty');

  await page.getByRole('button', { name: 'Workout 1 done' }).click();
  await page.getByRole('button', { name: 'Workout 2 done' }).click();
  await page.getByRole('button', { name: 'Diet done' }).click();
  await page.getByRole('button', { name: 'No alcohol done' }).click();
  for (let i = 0; i < 8; i += 1) await page.getByRole('button', { name: 'Add 16 ounces' }).click();
  await page.getByText(/the gallon/).waitFor();
  await page.getByRole('button', { name: 'Undo last pour' }).click();
  await page.getByText('112 / 128 oz').waitFor();
  await page.getByRole('button', { name: 'Add 16 ounces' }).click();
  await page.getByRole('button', { name: 'Reading done' }).click();

  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC',
    'base64',
  );
  await page.getByLabel('Choose progress photo').setInputFiles({ name: 'day.png', mimeType: 'image/png', buffer: png });
  await page.getByText('7 of 7').waitFor({ timeout: 8000 });
  await page.getByAltText(/Progress photo/).waitFor();
  await shot('02-today-complete');

  await page.getByRole('button', { name: /Workout 1/ }).nth(1).click();
  await page.getByLabel('Workout 1 type').fill('Garage weights');
  await page.getByLabel('Workout 1 type').blur();
  await page.waitForTimeout(500);
  await page.reload();
  await page.getByText('7 of 7').waitFor();
  await page.getByRole('button', { name: /Garage weights/ }).waitFor();

  await page.getByRole('button', { name: 'Workouts', exact: true }).click();
  await page.getByRole('heading', { name: 'Two 45-minute workouts' }).waitFor();
  const before = await page.locator('article').first().innerText();
  let changed = false;
  for (let i = 0; i < 4; i += 1) {
    await page.getByRole('button', { name: 'Shuffle outdoor workout' }).click();
    const after = await page.locator('article').first().innerText();
    if (after !== before) {
      changed = true;
      break;
    }
  }
  if (!changed) problems.push('shuffle did not change the outdoor suggestion');
  await page.getByRole('button', { name: 'Log this as the outdoor workout' }).or(page.getByRole('button', { name: 'Replace outdoor workout' })).click();
  const replace = page.getByRole('button', { name: 'Replace', exact: true });
  if (await replace.count()) await replace.click();
  await shot('03-ideas');

  await page.getByRole('button', { name: 'Progress', exact: true }).click();
  await page.getByRole('button', { name: 'Day 1, complete' }).waitFor();
  await page.getByRole('heading', { name: 'Progress photos' }).waitFor();
  await page.locator('.photo-grid button').first().click();
  await page.getByRole('img', { name: /Progress photo/ }).waitFor();
  await page.getByRole('button', { name: 'Close' }).click();
  await shot('04-progress');

  await page.getByRole('button', { name: 'You', exact: true }).click();
  await page.getByRole('radio', { name: 'Dark' }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  await shot('05-you-dark');
  await page.getByText(/Clock app/).waitFor();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download backup' }).click();
  const download = await downloadPromise;
  const backupPath = `${shots}/backup.json`;
  await download.saveAs(backupPath);

  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await page.getByRole('button', { name: 'Remove photo' }).click();
  await page.getByRole('button', { name: 'You', exact: true }).click();
  const minuteAgo = await page.evaluate(() => {
    const date = new Date(Date.now() - 60_000);
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  });
  await page.getByRole('checkbox', { name: /Nudge me/ }).check();
  await page.getByLabel('Reading and photo time').fill(minuteAgo);
  await page.getByText(/Reading and photo\./).waitFor({ timeout: 5000 });

  const earlier = await isoShift(-3);
  await page.getByLabel(/Start date/).fill(earlier);
  await page.getByRole('button', { name: 'Restart at Day 1' }).waitFor();
  await page.getByRole('button', { name: 'Restart at Day 1' }).click();
  await page.getByRole('button', { name: 'Progress', exact: true }).click();
  await page.getByText('Attempt 2').waitFor();
  await page.getByRole('button', { name: 'View days' }).waitFor();
  await shot('06-restart-history');

  await page.getByRole('button', { name: 'You', exact: true }).click();
  await page.getByLabel('Import backup file').setInputFiles(backupPath);
  await page.getByRole('button', { name: /Replace this phone/ }).click();
  await page.getByText('7 of 7').waitFor();
  await page.getByRole('button', { name: 'Progress', exact: true }).click();
  await page.getByText('Attempt 2').waitFor({ state: 'hidden' });

  await page.evaluate(async () => {
    const ready = await navigator.serviceWorker.ready;
    return Boolean(ready);
  });
  await context.setOffline(true);
  await page.reload();
  await page.getByText(/Offline/).waitFor({ timeout: 8000 });
  await page.getByRole('button', { name: 'Day 1, complete' }).waitFor();
  await shot('07-offline');

  const ignored = problems.filter((item) => !/favicon|manifest/i.test(item));
  if (ignored.length) {
    console.error(ignored.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('QA passed');
  }
} catch (error) {
  problems.push(error instanceof Error ? error.stack ?? error.message : String(error));
  await shot('failure').catch(() => {});
  console.error(problems.join('\n\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
}
