// Takes the landing page screenshots (public/landing/*.png) in light and dark.
//
// Needs a running app with screenshot data. To make one without touching your
// own database:
//
//   1. Copy a database to a file whose name contains "landing-shots" and fill it:
//        cd apps/api
//        DB_PATH=/tmp/landing-shots.db npx ts-node --transpile-only scripts/landing-shots-data.ts
//   2. Run an API on it, and a web dev server pointed at that API:
//        PORT=3001 DB_PATH=/tmp/landing-shots.db DEMO_DATA= npx ts-node --transpile-only src/server.ts
//        cd apps/web && API_PROXY_TARGET=http://127.0.0.1:3001 npx vite --port 5574 --strictPort
//   3. Capture (admin = any admin login on that database; staff = the one the data script makes):
//        SHOTS_URL=http://localhost:5574 SHOTS_ADMIN=demo-admin:<password> [SHOTS_CHANNEL=chrome] node scripts/landing-shots.mjs
//
// Files: <name>.png (light) and <name>-dark.png (dark), 1440x900 at 1.5x.

import { chromium } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.SHOTS_URL || 'http://localhost:5574';
const [ADMIN_USER, ADMIN_PASS] = (process.env.SHOTS_ADMIN || '').split(':');
const [STAFF_USER, STAFF_PASS] = (process.env.SHOTS_STAFF || 'staff:LabDemo2026').split(':');
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/landing');

if (!ADMIN_USER || !ADMIN_PASS) {
  console.error('Set SHOTS_ADMIN=<username>:<password> (an admin on the screenshot database).');
  process.exit(1);
}

async function session(browser, theme, user, pass) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1.5,
    colorScheme: theme,
  });
  // The app reads its theme from localStorage before it renders (index.html).
  await context.addInitScript((t) => localStorage.setItem('theme', t), theme);
  const res = await context.request.post(`${BASE}/api/v1/auth/login`, { data: { login: user, password: pass } });
  if (!res.ok()) throw new Error(`login as ${user} failed: ${res.status()} ${await res.text()}`);
  return context;
}

async function shot(page, name, theme) {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1200); // chart animations
  await page.mouse.move(0, 899); // no hover effects
  // The TanStack Query devtools button (dev builds only).
  await page.addStyleTag({ content: ".tsqd-parent-container, .tsqd-open-btn-container { display: none !important; }" });
  const file = path.join(OUT, `${name}${theme === 'dark' ? '-dark' : ''}.png`);
  await page.screenshot({ path: file });
  console.log('wrote', path.relative(process.cwd(), file));
}

/** A staff member with completed assessments, for the individual report. */
async function sampleUserId(context) {
  const res = await context.request.get(`${BASE}/api/v1/admin/users`);
  const { users } = await res.json();
  const pick = users.find((u) => u.role === 'staff' && u.department_name === 'Microbiology' && u.user_name !== STAFF_USER);
  if (!pick) throw new Error('no sample staff member found: run scripts/landing-shots-data.ts first');
  return pick.id;
}

// SHOTS_CHANNEL=chrome uses the installed Chrome instead of Playwright's own browser.
const browser = await chromium.launch({ channel: process.env.SHOTS_CHANNEL || undefined });
try {
  for (const theme of ['light', 'dark']) {
    const admin = await session(browser, theme, ADMIN_USER, ADMIN_PASS);
    const page = await admin.newPage();

    await page.goto(`${BASE}/wca/reports`);
    await page.locator('#report-bar-chart svg').first().waitFor();
    await shot(page, 'report-national', theme);

    await page.goto(`${BASE}/wca/reports/users/${await sampleUserId(admin)}`);
    await page.getByText('Competency radar').waitFor();
    await shot(page, 'report-individual', theme);

    await page.goto(`${BASE}/wca/reviews`);
    await page.getByRole('button', { name: 'Approve' }).first().waitFor();
    await shot(page, 'reviews', theme);
    await admin.close();

    // The survey as a staff member: pick Microbiology and answer the first question.
    const staff = await session(browser, theme, STAFF_USER, STAFF_PASS);
    const sp = await staff.newPage();
    await sp.goto(`${BASE}/wca/`);
    await sp.getByRole('combobox').first().click();
    await sp.getByRole('option', { name: 'Microbiology' }).click();
    await sp.waitForTimeout(1500);
    // A draft from an earlier run offers Resume; a fresh one shows the SurveyJS Start page.
    const resume = sp.getByRole('button', { name: 'Resume' });
    if (await resume.isVisible()) await resume.click();
    await sp.waitForTimeout(800);
    const start = sp.locator('input.sd-navigation__start-btn');
    if (await start.isVisible()) await start.click();
    await sp.getByText(/^Competent/).first().click();
    await shot(sp, 'survey', theme);
    await staff.close();
  }
} finally {
  await browser.close();
}
