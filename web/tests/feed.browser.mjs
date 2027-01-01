// Run against a separately started Vite server: pnpm --filter @meme-garden/web test:browser
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ headless: true });
try {
  for (const width of [320, 390, 430]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    const writes = [];
    page.on('request', r => { if (!['GET', 'HEAD'].includes(r.method())) writes.push(r.url()); });
    await page.goto('http://127.0.0.1:5173');
    const caption = () => page.locator('.scene-caption').innerText();
    await page.locator('.scene-caption').waitFor();
    await page.getByLabel('Search topics and artists').fill('Yunah');
    assert.equal(await page.getByRole('button', { name: 'Yunah', exact: true }).count(), 1);
    await page.getByRole('button', { name: 'Yunah', exact: true }).tap();
    assert.equal(await page.getByLabel('Search topics and artists').inputValue(), '');
    await page.getByRole('button', { name: 'All', exact: true }).tap();
    const first = await caption();
    await page.locator('.stage-tap').tap();
    assert.notEqual(await caption(), first, 'stage tap advances');
    const second = await caption();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: 650 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: width / 2, y: 300 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.notEqual(await caption(), second, 'touch swipe advances');
    await page.waitForTimeout(400);
    await page.getByLabel('Like meme').tap();
    await page.getByLabel('Replies', { exact: true }).tap();
    await page.locator('.sheet .chips button').first().tap();
    await page.reload();
    await page.getByLabel('Next meme').tap(); await page.getByLabel('Next meme').tap();
    assert.equal(await page.getByLabel('Unlike meme').count(), 1, 'like persisted');
    await page.getByLabel('Replies', { exact: true }).tap();
    assert.equal(await page.getByText('That made me smile!').count(), 1, 'reply persisted');
    await page.getByLabel('Close replies').tap();
    await page.getByLabel('Pause animation').tap();
    assert.equal(await page.locator('.scene.paused').count(), 1);
    await page.getByText('Create', { exact: true }).tap();
    await page.getByRole('button', { name: /K-pop/ }).first().tap();
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    await page.getByRole('button', { name: 'ILLIT', exact: true }).tap();
    const memberSlot = page.locator('.slot').filter({ has: page.getByRole('heading', { name: 'Choose member' }) });
    assert.deepEqual(await memberSlot.locator('button').allTextContents(), ['Yunah', 'Minju', 'Moka', 'Wonhee', 'Iroha', 'the whole group']);
    await memberSlot.getByRole('button', { name: 'Moka' }).tap();
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    for (const name of ['Zoom', 'Slide', 'Pop', 'Type On', 'Party', 'Spotlight']) {
      await page.getByRole('button', { name, exact: true }).tap();
      assert.equal(await page.getByRole('button', { name, exact: true }).getAttribute('aria-pressed'), 'true');
    }
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    assert.equal(await page.locator('.preset-spotlight').count(), 1);
    await page.getByRole('button', { name: 'Post to garden' }).tap();
    assert.equal(await page.getByText('✿ Your meme').count(), 1);
    assert.equal(await page.locator('.preset-spotlight').count(), 1);
    await page.getByLabel('Remove your meme').tap();
    assert.equal(await page.getByText('✿ Your meme').count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.deepEqual(writes, []);
    await context.close();
    console.log(`${width}px touch regression passed`);
  }
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:5173');
  await page.locator('.scene-caption').waitFor();
  assert.equal(await page.locator('.scene-bg').evaluate(el => getComputedStyle(el).animationName), 'none', 'reduced motion is static');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'landscape has no overflow');
  const first = await page.locator('.scene-caption').innerText();
  await page.keyboard.press('ArrowDown');
  assert.notEqual(await page.locator('.scene-caption').innerText(), first, 'keyboard advances');
  await page.getByLabel('Like meme').tap();
  assert.equal(await page.getByLabel('Unlike meme').count(), 1, 'touch toggles like once');
  await page.waitForTimeout(800);
  assert.equal(await page.getByLabel('Unlike meme').count(), 1, 'touch does not toggle twice');
  await context.close();
  console.log('landscape, reduced motion, keyboard and single-tap regressions passed');
} finally { await browser.close(); }
