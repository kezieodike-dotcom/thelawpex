import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
const base = process.env.TEST_BASE_URL || 'http://localhost:3000';
try {
  for (const touch of [true, false]) {
    const context = await browser.newContext({
      viewport: { width: touch ? 430 : 1280, height: 932 }, hasTouch: touch, isMobile: touch,
    });
    const page = await context.newPage();
    await page.goto(base + '/nigerian-laws/federation/const-1999#const-1999-page-10');
    const line = page.locator('article[data-page-number="10"] [data-reader-line]').filter({ hasText: 'Size of Senatorial' }).first();
    await line.scrollIntoViewIfNeeded();
    const word = await line.evaluate(element => {
      element.scrollIntoView({ block: 'center', behavior: 'instant' });
      const text = element.firstChild;
      const index = text.textContent.indexOf('Senatorial');
      const range = document.createRange();
      range.setStart(text, index);
      range.setEnd(text, index + 'Senatorial'.length);
      const rect = range.getClientRects()[0];
      return { left: rect.left, right: rect.right, y: rect.top + rect.height / 2 };
    });
    if (touch) {
      const client = await context.newCDPSession(page);
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: word.left + 5, y: word.y }] });
      await page.waitForTimeout(750); // Hold long enough for a long press.
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await page.mouse.move(word.left, word.y);
      await page.mouse.down();
      await page.mouse.move(word.right, word.y, { steps: 10 });
      await page.mouse.up();
    }
    const menu = page.getByRole('group', { name: 'Passage highlighting' });
    const activate = locator => touch ? locator.tap() : locator.click();
    await activate(menu.getByRole('button', { name: 'Highlight in blue' }));
    const mark = line.locator('mark[data-reader-saved]');
    assert.equal((await mark.innerText()).trim(), 'Senatorial');
    await page.reload();
    assert.equal(await mark.getAttribute('data-color'), 'blue');
    await activate(mark);
    await activate(menu.getByRole('button', { name: 'Highlight in pink' }));
    assert.equal(await mark.getAttribute('data-color'), 'pink');
    await activate(mark);
    await activate(menu.getByRole('button', { name: 'Remove highlight' }));
    assert.equal(await mark.count(), 0);
    await context.close();
  }
  console.log('Touch and mouse highlighting, persistence, recolouring and deletion passed.');
} finally {
  await browser.close();
}
