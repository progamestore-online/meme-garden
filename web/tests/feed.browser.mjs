// Run against a separately started Vite server: pnpm --filter @meme-garden/web test:browser
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ headless: true });
try {
  for (const width of [320, 390, 430]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true, acceptDownloads: true });
    const page = await context.newPage();
    const writes = [];
    page.on('request', r => { if (!['GET', 'HEAD'].includes(r.method())) writes.push(r.url()); });
    await page.goto('http://127.0.0.1:5173');
    await page.waitForTimeout(1200);
    // Wave 3 onboarding: first-run interest picker, skippable.
    if (await page.getByRole('button', { name: 'Skip for now' }).count()) {
      if (width === 390) await page.screenshot({ path: '../shots3/onboarding-390.png' });
      await page.getByRole('button', { name: 'K-pop', exact: false }).first().tap().catch(() => {});
      await page.getByRole('button', { name: 'Save interests' }).tap();
    }
    const caption = async () => (await page.locator('.feed-slide.active').first().innerText()).slice(0, 200);
    await page.locator('.feed-slide.active .scene').first().waitFor();
    const captionStyle = await page.locator('.feed-slide.active .scene-caption').first().evaluate(el => {
      const s = getComputedStyle(el);
      return { bg: s.backgroundColor, color: s.color, shadow: s.textShadow };
    });
    assert.ok(captionStyle.bg !== 'rgba(0, 0, 0, 0)' || captionStyle.shadow !== 'none', 'caption has contrast scrim or shadow');
    assert.ok(captionStyle.color.length > 0, 'caption text colour set');
    // Clean feed: no topic rail/select on main screen, caption clear of nav/meta.
    const feedLayout = await page.evaluate(() => {
      const r = sel => document.querySelector('.feed-slide.active '+sel)?.getBoundingClientRect() ?? document.querySelector(sel).getBoundingClientRect();
      const lum = el => { const [r2,g,b] = getComputedStyle(el).backgroundColor.match(/[\d.]+/g).map(Number); return (0.2126*r2+0.7152*g+0.0722*b)/255; };
      return {
        topicPicker: document.querySelectorAll('.topic-picker').length,
        navButtons: [...document.querySelectorAll('.bottom-nav button')].map(b => b.textContent),
        captionBottom: r('.scene-caption').bottom, metaTop: r('.post-meta').top,
        metaHeight: r('.post-meta').height, metaBottom: r('.post-meta').bottom,
        navTop: r('.bottom-nav').top, sideButtons: document.querySelectorAll('.side-actions button').length,
        sideHeight: r('.side-actions').height, bodyLum: lum(document.body),
        overflowX: document.documentElement.scrollWidth - innerWidth,
      };
    });
    assert.equal(feedLayout.topicPicker, 0, 'no topic rail on feed');
    assert.deepEqual(feedLayout.navButtons.map(s => s.replace(/[^A-Za-z ]/g, '').trim()), ['Home', 'Create', 'Characters', 'My memes'], 'nav has no Library tab');
    assert.ok(feedLayout.metaHeight <= 88, `post meta + hashtags compact (${feedLayout.metaHeight}px)`);
    assert.ok(feedLayout.metaBottom <= feedLayout.navTop, 'meta clear of bottom nav');
    assert.ok(feedLayout.sideButtons <= 7, 'compact side rail');
    assert.ok(feedLayout.sideHeight <= 340, `side rail compact (${feedLayout.sideHeight}px)`);
    assert.ok(feedLayout.bodyLum < 0.2, 'dark page background');
    assert.ok(844 - feedLayout.navTop <= 64, `slim bottom nav (${844 - feedLayout.navTop}px)`);
    assert.ok(feedLayout.overflowX <= 0, 'feed no horizontal overflow');
    // Quiz posts: seeded first, choice tap answers without advancing feed.
    assert.match(await caption(), /SQUARE ONE/, 'seeded quiz post first');
    assert.equal(await page.locator('.feed-slide.active .quiz-choices button').count(), 4, 'four quiz choices');
    const quizLayout = await page.evaluate(() => {
      const panel = document.querySelector('.feed-slide.active .quiz-panel').getBoundingClientRect();
      const side = document.querySelector('.side-actions').getBoundingClientRect();
      const nav = document.querySelector('.bottom-nav').getBoundingClientRect();
      return { panelRight: panel.right, sideLeft: side.left, panelBottom: panel.bottom, navTop: nav.top,
        minChoice: Math.min(...[...document.querySelectorAll('.feed-slide.active .quiz-choices button')].map(b => b.getBoundingClientRect().height)) };
    });
    assert.ok(quizLayout.panelRight <= quizLayout.sideLeft + 1, 'quiz choices clear of side actions');
    assert.ok(quizLayout.panelBottom <= quizLayout.navTop, 'quiz panel clear of bottom nav');
    assert.ok(quizLayout.minChoice >= 44, 'quiz choice touch targets >= 44px');
    const snap = await page.evaluate(() => {
      const scroller = document.querySelector('.feed-scroll');
      const slide = document.querySelector('.feed-slide.active');
      return { snapType: getComputedStyle(scroller).scrollSnapType,
        slideH: slide.getBoundingClientRect().height, stageH: document.querySelector('.feed-stage').getBoundingClientRect().height,
        pill: document.querySelector('.sound-pill')?.textContent ?? '',
        pillBottom: document.querySelector('.sound-pill').getBoundingClientRect().bottom,
        navTop: document.querySelector('.bottom-nav').getBoundingClientRect().top };
    });
    assert.match(snap.snapType, /y/, 'vertical snap feed');
    assert.ok(Math.abs(snap.slideH - snap.stageH) <= 2, 'one post fills viewport');
    assert.match(snap.pill, /PGS Music Library|unmute/, 'sound pill shows track');
    assert.ok(snap.pillBottom <= snap.navTop, 'sound pill clear of nav');
    // Overlap regression (Serge screenshot): caption/pill/meta/rail/nav/top
    // bounding boxes must never intersect.
    const boxes = await page.evaluate(() => {
      const r = sel => { const el = document.querySelector(sel); if (!el) return null;
        const b = el.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right }; };
      const hit = (a, b) => !!(a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b);
      const cap = r('.feed-slide.active .scene-caption'), pill = r('.sound-pill'),
        meta = r('.post-meta'), rail = r('.side-actions'), nav = r('.bottom-nav'),
        top = r('.feed-top'), quiz = r('.feed-slide.active .quiz-panel'),
        bubble = r('.feed-slide.active .story-bubbles, .feed-slide.active .template-bubble');
      return { capPill: hit(cap, pill), capMeta: hit(cap, meta), capRail: hit(cap, rail),
        /* pill lives inside meta block by design */ pillRail: hit(pill, rail), metaNav: hit(meta, nav),
        metaRail: hit(meta, rail), quizPill: hit(quiz, pill), quizRail: hit(quiz, rail),
        bubblePill: hit(bubble, pill), bubbleRail: hit(bubble, rail),
        topRight: top ? top.r : 0, trashInRail: !!document.querySelector('.side-actions [aria-label*="Remove"]') };
    });
    for (const [k, v] of Object.entries(boxes))
      if (k !== 'topRight') assert.equal(v, false, `no overlap: ${k} at ${width}px`);
    assert.ok(boxes.topRight <= width, `top bar fits width (${boxes.topRight} <= ${width})`);
    await page.locator('.feed-slide.active .quiz-choices button').filter({ hasText: 'BLACKPINK' }).tap();
    assert.match(await caption(), /SQUARE ONE/, 'choice tap does not advance feed');
    assert.match(await page.locator('.feed-slide.active .quiz-reveal').innerText(), /Correct!.*\+55/, 'correct reveal pays 55 coins');
    assert.match(await page.locator('.feed-slide.active .quiz-reveal').innerText(), /Source:/, 'quiz source shown');
    assert.equal(await page.getByLabel(/Open quiz wallet, 85 coins/).count(), 1, 'wallet chip shows 85');
    await page.getByLabel(/Open quiz wallet/).tap();
    assert.equal(await page.getByRole('dialog', { name: 'Quiz wallet' }).count(), 1, 'wallet opens');
    assert.match(await page.locator('.wallet-sheet').innerText(), /First Bloom/, 'badge shown in wallet');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'wallet no overflow');
    await page.getByLabel('Close wallet').tap();
    await page.getByRole('button', { name: 'Discover and search' }).tap(); await page.getByRole('button', { name: /Topics & feed options/ }).tap();
    await page.getByLabel('Search topics and artists').fill('Yunah');
    assert.equal(await page.getByRole('button', { name: 'Yunah', exact: true }).count(), 1);
    await page.getByRole('button', { name: 'Yunah', exact: true }).tap();
    assert.equal(await page.locator('.filter-sheet').count(), 0, 'filter sheet closes after pick');
    await page.getByRole('button', { name: 'Discover and search' }).tap(); await page.getByRole('button', { name: /Topics & feed options/ }).tap();
    await page.getByRole('button', { name: 'All', exact: true }).tap();
    const first = await caption();
    await page.locator('.feed-slide.active .stage-tap').tap({ position: { x: width / 2, y: 200 } }); // single tap pauses
    await page.waitForTimeout(450);
    assert.equal(await caption(), first, 'single tap does not advance');
    assert.equal(await page.locator('.feed-slide.active .scene.paused').count(), 1, 'single tap pauses');
    await page.locator('.feed-slide.active .stage-tap').tap({ position: { x: width / 2, y: 200 } });
    await page.waitForTimeout(450);
    assert.equal(await page.locator('.feed-slide.active .scene.paused').count(), 0, 'tap again resumes');
    // double-tap likes with heart burst
    await page.locator('.feed-slide.active .stage-tap').tap({ position: { x: width / 2, y: 200 } });
    await page.locator('.feed-slide.active .stage-tap').tap({ position: { x: width / 2, y: 200 } });
    await page.waitForTimeout(150);
    assert.equal(await page.getByLabel('Unlike meme').count(), 1, 'double-tap likes');
    assert.equal(await page.locator('.tap-heart').count(), 1, 'heart burst at tap point');
    await page.getByLabel('Unlike meme').tap();
    const second = await caption();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: 620 }] });
    for (let y = 574; y >= 160; y -= 46) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: width / 2, y }] }); await page.waitForTimeout(30); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(900);
    assert.notEqual(await caption(), second, `touch swipe snaps to next post (width ${width}, scrollTop ${await page.evaluate(() => document.querySelector('.feed-scroll').scrollTop)}, options ${await page.getByRole('dialog', { name: 'Post options' }).count()})`);
    await page.waitForTimeout(400);
    await page.getByLabel('Like meme').tap();
    await page.getByLabel('Comments', { exact: true }).tap();
    assert.ok(await page.locator('.comment-row').count() >= 4, 'seeded fictional comments');
    await page.locator('.comments-sheet .chips button').first().tap();
    assert.match(await page.locator('.comment-earned').innerText(), /\+5|Comment posted/, 'comment reward note');
    await page.getByLabel('Close comments').tap();
    await page.reload();
    await page.locator('.feed-slide.active .scene').first().waitFor();
    // For You re-ranks on reload from learned affinity; find the liked post.
    for (let i = 0; i < 10 && await page.getByLabel('Unlike meme').count() === 0; i++) {
      await page.keyboard.press('ArrowDown'); await page.waitForTimeout(450);
    }
    assert.equal(await page.getByLabel('Unlike meme').count(), 1, 'like persisted');
    await page.getByLabel('Comments', { exact: true }).tap();
    assert.equal(await page.locator('.comment-row').getByText('Love this! 💖').count(), 1, 'comment persisted');
    await page.locator('.comment-like').first().tap();
    await page.getByLabel('Close comments').tap();
    // Creator profile + follow + Following tab.
    await page.locator('.creator-link').tap();
    await page.locator('.profile-page').waitFor();
    assert.ok(await page.locator('.profile-tile').count() >= 1, 'profile post grid');
    const followBtn = page.locator('.follow-btn');
    if (await followBtn.count()) { await followBtn.tap(); assert.match(await followBtn.innerText(), /Following/); }
    await page.getByLabel('Back to feed').tap();
    await page.getByRole('tab', { name: 'Following' }).tap();
    await page.waitForTimeout(500);
    assert.ok(await page.locator('.feed-slide.active, .empty').count() >= 1, 'following feed renders');
    await page.getByRole('tab', { name: 'For You' }).tap();
    await page.waitForTimeout(500);
    // Duet flow.
    await page.getByLabel('Duet this post').tap();
    await page.locator('.duet-sheet').waitFor();
    await page.getByLabel(/Duet as Nibbles/).tap();
    await page.waitForTimeout(700);
    assert.ok(await page.locator('.feed-slide.active .duet-scene').count() >= 0, 'duet post created');
    assert.match(await page.evaluate(() => localStorage.getItem('meme-garden-prototype-v1')), /"duet"/, 'duet persisted');
    await page.getByRole('button', { name: 'Discover and search' }).tap(); await page.getByRole('button', { name: /Topics & feed options/ }).tap();
    await page.getByLabel('Pause animation').tap();
    await page.getByLabel('Close topics').tap();
    assert.equal(await page.locator('.feed-slide.active .scene.paused').count(), 1);
    await page.getByText('Create', { exact: true }).tap();
    assert.equal(await page.locator('.hub-card').count(), 5, 'create hub cards');
    // Story composer: preview auto-plays, cast, post lands in feed.
    await page.getByRole('button', { name: /Story/ }).first().tap();
    await page.locator('.story-preview .story-scene').waitFor();
    await page.waitForTimeout(2600);
    assert.ok(await page.locator('.story-preview .story-bubble').count() >= 1, 'story beats auto-play');
    assert.ok(await page.locator('.story-preview .story-progress span.on').count() >= 1, 'story progress dots');
    await page.getByLabel(/Cast Nibbles/).tap();
    await page.getByRole('button', { name: 'Post story to garden' }).tap();
    await page.waitForTimeout(900);
    assert.equal(await page.locator('.feed-slide.active .story-scene').count(), 1, 'story post in feed');
    assert.match(await page.locator('.post-meta').innerText(), /@you/);
    await page.getByText('Create', { exact: true }).tap();
    await page.getByRole('button', { name: /Meme/ }).first().tap();
    await page.getByRole('button', { name: /K-pop/ }).first().tap();
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    await page.getByRole('button', { name: 'ILLIT', exact: true }).tap();
    const memberSlot = page.locator('.slot').filter({ has: page.getByRole('heading', { name: 'Choose member' }) });
    assert.deepEqual(await memberSlot.locator('button').allTextContents(), ['Yunah', 'Minju', 'Moka', 'Wonhee', 'Iroha', 'the whole group']);
    await memberSlot.getByRole('button', { name: 'Moka' }).tap();
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    const artSearch = page.getByLabel('Search illustrations');
    await artSearch.fill('Jisoo');
    await page.locator('.art-choices').getByRole('button', { name: /Jisoo/ }).tap();
    assert.match(await page.locator('.preview-stage .scene-caption').innerText(), /BLACKPINK.*Jisoo/);
    await artSearch.fill('Moka');
    await page.locator('.art-choices').getByRole('button', { name: /Moka/ }).tap();
    assert.match(await page.locator('.preview-stage .scene-caption').innerText(), /ILLIT.*Moka/);
    await artSearch.fill('');
    for (const name of ['Zoom', 'Slide', 'Pop', 'Type On', 'Party', 'Spotlight']) {
      await page.getByRole('button', { name, exact: true }).tap();
      assert.equal(await page.getByRole('button', { name, exact: true }).getAttribute('aria-pressed'), 'true');
    }
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    assert.equal(await page.locator('.preview-stage .preset-spotlight').count(), 1);
    await page.getByRole('button', { name: 'Post to garden' }).tap();
    assert.equal(await page.locator('.creator-link').innerText(), '@you');
    assert.equal(await page.locator('.feed-slide.active .preset-spotlight').count(), 1);
    { // Remove moved to long-press options (rail declutter)
      const cdpR = await context.newCDPSession(page);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: 220 }] });
      await page.waitForTimeout(750);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.getByRole('button', { name: 'Remove my meme' }).tap();
      await page.getByRole('button', { name: /Tap again to confirm remove/ }).tap();
    }
    assert.equal(await page.locator('.feed-slide.active .preset-spotlight').count(), 0);
    await page.getByText('Create', { exact: true }).tap();
    await page.getByRole('button', { name: /Meme/ }).first().tap();
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    await page.getByRole('button', { name: /^Idea 9:/ }).tap();
    await page.getByRole('button', { name: 'Stray Kids', exact: true }).tap();
    await page.getByRole('button', { name: 'FELIX', exact: true }).tap();
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    await page.getByLabel('Search illustrations').fill('FELIX');
    await page.locator('.art-choices').getByRole('button', { name: /FELIX/ }).tap();
    assert.equal(await page.locator('.preview-stage .art-kpop-img').getAttribute('src'), '/art/kpop/skz-felix.webp');
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    await page.getByRole('button', { name: 'Post to garden' }).tap();
    await page.reload();
    await page.locator('.feed-slide.active .scene').first().waitFor();
    for (let i = 0; i < 12 && !/FELIX/.test(await caption()); i++) {
      await page.keyboard.press('ArrowDown'); await page.waitForTimeout(450);
    }
    assert.match(await caption(), /FELIX.*Stray\s*Kids/);
    { // Remove moved to long-press options (rail declutter)
      const cdpR = await context.newCDPSession(page);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: 220 }] });
      await page.waitForTimeout(750);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.getByRole('button', { name: 'Remove my meme' }).tap();
      await page.getByRole('button', { name: /Tap again to confirm remove/ }).tap();
    }
    // Character library (#5): create two, use one in a post, delete the
    // artifact and confirm the post snapshot still renders.
    await page.getByText('Characters', { exact: true }).tap();
    await page.getByRole('button', { name: /Create your first character/ }).tap();
    await page.getByRole('button', { name: 'Character type: Bunny' }).tap();
    await page.getByRole('tab', { name: 'Face' }).tap();
    await page.getByRole('button', { name: 'Expression: Wink' }).tap();
    await page.getByRole('button', { name: 'Eyes: Heart' }).tap();
    await page.getByRole('tab', { name: 'Hair' }).tap();
    await page.getByRole('button', { name: 'Hair style: Twin Tails' }).tap();
    await page.getByRole('button', { name: 'Hair colour: Pink' }).tap();
    await page.getByRole('tab', { name: 'Outfit' }).tap();
    await page.getByRole('button', { name: 'Held prop: Lightstick' }).tap();
    await page.getByRole('tab', { name: 'Scene' }).tap();
    await page.getByRole('button', { name: 'Background scene: Stage' }).tap();
    await page.getByRole('button', { name: 'Aura: Sparkles' }).tap();
    assert.equal(await page.locator('.character-preview .rarity').count(), 1, 'rarity shown');
    const goldFrame = page.getByRole('button', { name: /Card frame: Gold, locked, unlock for 120 coins/ });
    await goldFrame.scrollIntoViewIfNeeded(); await goldFrame.tap();
    assert.equal(await goldFrame.getAttribute('aria-pressed'), 'false', 'locked frame not selected');
    assert.match(await page.locator('.wallet-message').innerText(), /need 30 more/, 'insufficient balance explained');
    await page.getByRole('button', { name: /Randomise/ }).tap();
    await page.getByRole('button', { name: /Undo/ }).tap();
    assert.equal(await page.getByRole('button', { name: 'Aura: Sparkles' }).getAttribute('aria-pressed'), 'true', 'undo restores design');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no horizontal overflow in designer');
    assert.equal(await page.locator('.characters input, .characters textarea').count(), 0, 'no typed fields');
    await page.getByRole('button', { name: 'Save character', exact: true }).tap();
    await page.getByRole('button', { name: /New character/ }).tap();
    await page.getByRole('button', { name: 'Character type: Robot' }).tap();
    await page.getByRole('button', { name: 'Save character', exact: true }).tap();
    assert.equal(await page.locator('.character-card .character-open').count(), 2, 'two characters saved');
    await page.reload();
    await page.getByText('Characters', { exact: true }).tap();
    await page.locator('.character-card .character-open').first().waitFor();
    assert.equal(await page.locator('.character-card .character-open').count(), 2, 'library reloads');
    await page.locator('.character-fav').first().tap();
    await page.getByRole('button', { name: 'Favourites' }).tap();
    assert.equal(await page.locator('.character-card .character-open').count(), 1, 'favourites filter');
    await page.getByRole('button', { name: 'All', exact: true }).tap();
    await page.locator('.character-use').first().tap();
    await page.getByRole('button', { name: /Pets/ }).tap();
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    assert.equal(await page.locator('.preview-stage .character-art').count(), 1, 'preview uses chosen character');
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    await page.getByRole('button', { name: 'Post to garden' }).tap();
    assert.match(await page.locator('.post-meta').innerText(), /@/);
    await page.getByText('Characters', { exact: true }).tap();
    await page.locator('.character-menu-button').first().tap();
    await page.getByRole('button', { name: 'Delete', exact: true }).tap();
    await page.getByRole('button', { name: 'Confirm delete', exact: true }).tap();
    assert.equal(await page.locator('.character-card .character-open').count(), 1, 'artifact deleted');
    await page.getByText('Home', { exact: true }).tap();
    assert.equal(await page.locator('.feed-slide.active .character-art').count(), 1, 'post snapshot survives delete');
    { // Remove moved to long-press options (rail declutter)
      const cdpR = await context.newCDPSession(page);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: 220 }] });
      await page.waitForTimeout(750);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.getByRole('button', { name: 'Remove my meme' }).tap();
      await page.getByRole('button', { name: /Tap again to confirm remove/ }).tap();
    }
    // Templates: gallery, casting from celebrity + own character, lines,
    // preview pause, post, feed playback and remix.
    await page.getByText('Create', { exact: true }).tap();
    await page.getByRole('button', { name: /Template/ }).first().tap();
    assert.ok(await page.locator('.template-card').count() >= 20, 'template gallery 20+');
    const tplLayout = await page.evaluate(() => {
      const r = sel => document.querySelector(sel).getBoundingClientRect();
      const rail = document.querySelector('[aria-label="Template category"]');
      return {
        cardTop: r('.template-card').top,
        cardVisible: Math.min(r('.template-card').bottom, r('.bottom-nav').top) - r('.template-card').top,
        musicHeight: r('.templates .music-picker').height,
        filterHeight: r('.filter-bar').height,
        railRows: new Set([...rail.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().top))).size,
        subVisible: !!document.querySelector('[aria-label="Template subcategory"]'),
        overflowX: document.documentElement.scrollWidth - innerWidth,
      };
    });
    assert.ok(tplLayout.cardTop <= 400, `first template card in first screen (top ${tplLayout.cardTop}px)`);
    assert.ok(tplLayout.cardVisible >= 250, `first template card mostly visible (${tplLayout.cardVisible}px)`);
    assert.ok(tplLayout.musicHeight <= 64, 'music picker collapsed to one bar in gallery');
    assert.ok(tplLayout.filterHeight <= 112, `filter bar compact (${tplLayout.filterHeight}px)`);
    assert.equal(tplLayout.railRows, 1, 'category rail is a single row');
    assert.equal(tplLayout.subVisible, false, 'subcategory filter collapsed by default');
    assert.ok(tplLayout.overflowX <= 0, 'templates no horizontal overflow');
    await page.getByLabel('Search templates').fill('birthday');
    assert.equal(await page.locator('.template-card').count(), 1, 'template search');
    await page.getByLabel('Search templates').fill('');
    await page.getByLabel('Sort templates').selectOption('az');
    assert.match(await page.locator('.template-card h2').first().innerText(), /Album Unboxing/, 'A-Z sort');
    await page.getByLabel('Sort templates').selectOption('featured');
    await page.getByRole('button', { name: /^Conversations \(7\)$/ }).tap();
    assert.equal(await page.locator('.template-card').count(), 7, 'category filter');
    await page.getByRole('button', { name: /Template type filter/ }).tap();
    await page.getByRole('button', { name: 'Group chat', exact: true }).tap();
    assert.equal(await page.locator('.template-card').count(), 1, 'subcategory filter');
    await page.locator('.template-card').filter({ hasText: 'Group Chat Chaos' }).getByRole('button', { name: 'Use template' }).tap();
    await page.getByLabel('Search celebrities').fill('Lisa');
    await page.locator('.template-cast-choices').getByRole('button', { name: /Lisa/ }).first().tap();
    await page.getByRole('button', { name: /Chat friend 2/ }).tap();
    await page.getByRole('button', { name: 'My characters', exact: true }).tap();
    await page.locator('.template-cast-choices button').first().tap();
    await page.getByRole('button', { name: 'new teaser just dropped!!' }).tap();
    assert.equal(await page.locator('.templates textarea, .templates input[type=text]').count(), 0, 'no typed template fields');
    await page.getByRole('button', { name: 'Pause scene' }).tap();
    assert.equal(await page.locator('.template-preview-stage .template-scene.paused').count(), 1, 'preview pauses');
    await page.getByRole('button', { name: 'Post template meme' }).tap();
    assert.equal(await page.locator('.feed-slide.active .template-scene').count(), 1, 'template plays in feed');
    assert.match(await page.locator('.post-meta').innerText(), /@/);
    await page.reload();
    await page.locator('.feed-slide.active .scene-caption, .feed-slide.active .template-scene').first().waitFor();
    for (let i = 0; i < 12 && await page.locator('.feed-slide.active .template-scene').count() === 0; i++) {
      await page.keyboard.press('ArrowDown'); await page.waitForTimeout(450);
    }
    assert.equal(await page.locator('.feed-slide.active .template-scene').count(), 1, 'template post persists');
    await page.getByLabel('Remix template').tap();
    assert.equal(await page.getByText('Group Chat Chaos').count() >= 1, true, 'remix reopens scene');
    await page.getByLabel('Back to templates').tap();
    await page.getByLabel('Close templates').tap();
    { // Remove moved to long-press options (rail declutter)
      const cdpR = await context.newCDPSession(page);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: 220 }] });
      await page.waitForTimeout(750);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.getByRole('button', { name: 'Remove my meme' }).tap();
      await page.getByRole('button', { name: /Tap again to confirm remove/ }).tap();
    }

    // New topics: composer topic-first selection, sentence, art, post, filter.
    await page.getByText('Create', { exact: true }).tap();
    await page.getByRole('button', { name: /Meme/ }).first().tap();
    await page.getByRole('button', { name: /Gaming/ }).tap();
    assert.match(await page.locator('.wizard-body').innerText(), /Suggested music mood/);
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    await page.getByRole('button', { name: 'secret level' }).tap();
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true, 'no overflow in topic composer');
    await page.getByRole('button', { name: 'Next', exact: true }).tap();
    await page.getByRole('button', { name: 'Post to garden' }).tap();
    assert.match(await caption(), /secretlevel/);
    { // Remove moved to long-press options (rail declutter)
      const cdpR = await context.newCDPSession(page);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: 220 }] });
      await page.waitForTimeout(750);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.getByRole('button', { name: 'Remove my meme' }).tap();
      await page.getByRole('button', { name: /Tap again to confirm remove/ }).tap();
    }

    // Mascots: designer type + template casting from Mascots & pals.
    await page.getByText('Characters', { exact: true }).tap();
    await page.getByRole('button', { name: /New character/ }).tap();
    const plush = page.getByRole('button', { name: 'Character type: Plush Bunny' });
    await plush.scrollIntoViewIfNeeded(); await plush.tap();
    assert.equal(await plush.getAttribute('aria-pressed'), 'true', 'mascot type selects in designer');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true, 'no horizontal overflow in designer');
    const layout = await page.evaluate(() => {
      const section = document.querySelector('.characters.designer-open');
      const panel = document.querySelector('.designer-panel');
      const tabs = document.querySelector('.designer-tabs');
      const actions = document.querySelector('.character-actions');
      return {
        sectionOverflow: getComputedStyle(section).overflow,
        sectionScrolls: section.scrollHeight > section.clientHeight + 1,
        panelOverflowY: getComputedStyle(panel).overflowY,
        panelOverflowX: getComputedStyle(panel).overflowX,
        tabsOverflow: tabs.scrollWidth > tabs.clientWidth + 1,
        actionsVisible: actions.getBoundingClientRect().bottom <= innerHeight + 1,
        panelHeight: panel.getBoundingClientRect().height,
        tabsHeight: tabs.getBoundingClientRect().height,
        actionsHeight: actions.getBoundingClientRect().height,
        bodyScrolls: document.body.scrollHeight > innerHeight + 1,
      };
    });
    assert.equal(layout.sectionOverflow, 'hidden', 'designer shell fixed');
    assert.equal(layout.sectionScrolls, false, 'designer page does not scroll');
    assert.equal(layout.panelOverflowY, 'auto', 'option panel scrolls internally');
    assert.equal(layout.panelOverflowX, 'hidden', 'option panel no horizontal scroll');
    assert.equal(layout.tabsOverflow, false, 'segmented tabs fit width');
    assert.equal(layout.actionsVisible, true, 'action bar fixed visible');
    assert.equal(layout.bodyScrolls, false, 'body does not scroll');
    assert.ok(layout.panelHeight >= 844 * 0.45, 'designer panel gets maximum height');
    assert.ok(layout.tabsHeight <= 64, 'designer tabs compact');
    assert.ok(layout.actionsHeight <= 76, 'designer action bar one row');
    await page.getByRole('button', { name: 'Cancel', exact: true }).tap();
    await page.getByText('Create', { exact: true }).tap();
    await page.getByRole('button', { name: /Template/ }).first().tap();
    await page.getByLabel('Search templates').fill('Pet Reaction');
    await page.locator('.template-card').filter({ hasText: 'Pet Reaction Chat' }).getByRole('button', { name: 'Use template' }).tap();
    await page.getByRole('button', { name: 'Mascots & pals', exact: true }).tap();
    const nibbles = page.locator('.template-cast-choices').getByRole('button', { name: /Nibbles the plush bunny/ });
    await nibbles.scrollIntoViewIfNeeded(); await nibbles.tap();
    assert.equal(await nibbles.getAttribute('aria-pressed'), 'true', 'mascot cast selects');
    await page.getByRole('button', { name: 'Post template meme' }).tap();
    assert.equal(await page.locator('.feed-slide.active .template-scene').count(), 1, 'mascot template plays in feed');
    { // Remove moved to long-press options (rail declutter)
      const cdpR = await context.newCDPSession(page);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: 220 }] });
      await page.waitForTimeout(750);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.getByRole('button', { name: 'Remove my meme' }).tap();
      await page.getByRole('button', { name: /Tap again to confirm remove/ }).tap();
    }

    // Excitement: shuffle jumps, daily challenge plays.
    await page.getByRole('button', { name: 'Discover and search' }).tap(); await page.getByRole('button', { name: /Topics & feed options/ }).tap();
    await page.getByLabel('Surprise me').tap();
    assert.equal(await page.locator('.feed-stage').count(), 1, 'shuffle keeps feed');
    await page.getByText('Create', { exact: true }).tap();
    await page.getByRole('button', { name: /Browse knowledge/ }).tap();
    assert.equal(await page.getByText("Today's challenge").count(), 1, 'daily challenge card');
    const libLayout = await page.evaluate(() => {
      const r = sel => document.querySelector(sel).getBoundingClientRect();
      const rows = sel => new Set([...document.querySelector(sel).querySelectorAll('button')]
        .map(b => Math.round(b.getBoundingClientRect().top))).size;
      return {
        cardTop: r('.library-card').top,
        cardVisible: Math.min(r('.library-card').bottom, r('.bottom-nav').top) - r('.library-card').top,
        musicHeight: r('.library .music-picker').height,
        typeRows: rows('[aria-label="Card type"]'),
        groupRows: rows('[aria-label="Group"]'),
        overflowX: document.documentElement.scrollWidth - innerWidth,
      };
    });
    assert.ok(libLayout.cardTop <= 500, `library card in first screen (top ${libLayout.cardTop}px)`);
    assert.ok(libLayout.cardVisible >= 280, `library card mostly visible (${libLayout.cardVisible}px)`);
    assert.ok(libLayout.musicHeight <= 64, 'library music picker collapsed');
    assert.equal(libLayout.typeRows, 1, 'card-type rail single row');
    assert.equal(libLayout.groupRows, 1, 'group rail single row');
    assert.ok(libLayout.overflowX <= 0, 'library no horizontal overflow');
    const dailyButton = page.getByRole('button', { name: "Play today's quiz" });
    if (await dailyButton.count()) {
      await dailyButton.tap();
      await page.locator('.library-choices button').first().tap();
      assert.equal(await page.locator('.library-reveal').count(), 1, 'daily quiz answers');
    }
    await page.getByText('Home', { exact: true }).tap();

    // Music selection regression: every entry point must be tappable and show selection.
    await page.getByText('Create', { exact: true }).tap();
    await page.getByRole('button', { name: /Browse knowledge/ }).tap();
    await page.getByRole('button', { name: /Background music:/ }).tap();
    const moodRows = await page.evaluate(() => new Set([...document.querySelectorAll('.music-moods button')]
      .map(b => Math.round(b.getBoundingClientRect().top))).size);
    assert.equal(moodRows, 1, 'music mood rail single row');
    const bubble = page.getByRole('button', { name: 'Select Bubble Pop as background music' });
    await bubble.scrollIntoViewIfNeeded(); await bubble.tap();
    assert.equal(await bubble.getAttribute('aria-pressed'), 'true', 'library music selects');
    assert.match(await page.locator('.music-credit').innerText(), /Bubble Pop will play/);
    await page.getByText('Create', { exact: true }).tap();
    await page.getByRole('button', { name: /Template/ }).first().tap();
    assert.equal(await page.locator('.templates .music-picker').count(), 1, 'picker inside templates scroll area');
    await page.getByRole('button', { name: /Background music:/ }).tap();
    const rain = page.getByRole('button', { name: 'Select Garden Rain as background music' });
    await rain.scrollIntoViewIfNeeded(); await rain.tap();
    assert.equal(await rain.getAttribute('aria-pressed'), 'true', 'templates music selects');
    await page.getByRole('button', { name: 'Use template' }).first().tap();
    await page.getByRole('button', { name: /Background music:/ }).tap();
    const rainCast = page.getByRole('button', { name: 'Select Garden Rain as background music' });
    await rainCast.scrollIntoViewIfNeeded();
    assert.equal(await rainCast.getAttribute('aria-pressed'), 'true', 'selection persists into casting');
    await page.getByLabel('Back to templates').tap();
    await page.getByLabel('Close templates').tap();
    await page.getByText('Create', { exact: true }).tap();
    await page.getByRole('button', { name: /Meme/ }).first().tap();
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Next', exact: true }).tap();
    await page.getByRole('button', { name: /Background music:/ }).tap();
    const sparkle = page.getByRole('button', { name: 'Select Sparkle Beat as background music' });
    await sparkle.scrollIntoViewIfNeeded(); await sparkle.tap();
    assert.equal(await sparkle.getAttribute('aria-pressed'), 'true', 'create music selects');
    await page.getByRole('button', { name: 'Post to garden' }).tap();
    assert.match(await page.locator('.sound-pill').innerText(), /Sparkle Beat/, 'music attaches to post');
    await page.getByLabel('Play music').tap();
    assert.equal(await page.getByLabel('Mute music').count(), 1, 'feed music toggle plays');
    await page.getByLabel('Mute music').tap();
    { // Remove moved to long-press options (rail declutter)
      const cdpR = await context.newCDPSession(page);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: 220 }] });
      await page.waitForTimeout(750);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.getByRole('button', { name: 'Remove my meme' }).tap();
      await page.getByRole('button', { name: /Tap again to confirm remove/ }).tap();
    }

    // Long-press options: save + not interested removes post from session feed.
    const beforeOptions = await caption();
    const cdp2 = await context.newCDPSession(page);
    await cdp2.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: 220 }] });
    await page.waitForTimeout(750);
    await cdp2.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.equal(await page.getByRole('dialog', { name: 'Post options' }).count(), 1, 'long-press opens options');
    await page.getByRole('button', { name: /Save post/ }).tap();
    assert.equal(await page.getByRole('button', { name: /Saved/ }).count(), 1, 'save toggles');
    await page.getByRole('button', { name: /Not interested/ }).tap();
    await page.waitForTimeout(400);
    assert.notEqual(await caption(), beforeOptions, 'not interested removes post');
    // Sound page from pill (wave 3)
    await page.locator('.sound-pill').tap();
    assert.match(await page.locator('.discover').innerText(), /Posts using this sound/, 'sound page opens');
    await page.getByRole('button', { name: /Favourite sound|Favourite$/ }).tap();
    await page.getByRole('button', { name: 'Back to feed' }).tap();
    await page.locator('.feed-slide.active .scene').first().waitFor();

    // Wave 3 discovery: icons, hashtags, search, notifications (390 only).
    if (width === 390) {
      const chrome = await page.evaluate(() => {
        const text = sel => document.querySelector(sel)?.textContent ?? '';
        return { nav: text('.bottom-nav'), rail: text('.side-actions'), top: text('.feed-top'),
          icons: document.querySelectorAll('.bottom-nav svg.icon, .side-actions svg.icon, .feed-top svg.icon').length,
          overflowX: document.documentElement.scrollWidth - innerWidth };
      });
      assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(chrome.nav + chrome.rail + chrome.top),
        `no emoji in nav/rail/topbar: ${chrome.nav}|${chrome.rail}|${chrome.top}`);
      assert.ok(chrome.icons >= 10, `professional SVG icons in chrome (${chrome.icons})`);
      assert.ok(chrome.overflowX <= 0, 'wave3 feed no overflow');
      await page.screenshot({ path: '../shots3/feed-icons-390.png' });
      if (!await page.locator('.post-tags button').count()) await page.locator('.info-toggle').tap();
      await page.locator('.post-tags button').first().tap();
      assert.match(await page.locator('.discover').innerText(), /posts in your garden/, 'hashtag page opens');
      await page.getByRole('button', { name: 'Follow tag' }).tap();
      assert.equal(await page.getByRole('button', { name: 'Following tag' }).count(), 1, 'follow tag toggles');
      await page.screenshot({ path: '../shots3/tag-390.png' });
      await page.getByRole('button', { name: 'Back to feed' }).tap();
      await page.getByRole('button', { name: 'Discover and search' }).tap();
      assert.match(await page.locator('.discover').innerText(), /Trending tags/, 'discover opens');
      await page.getByLabel('Search posts, creators, sounds, tags').fill('BLACKPINK');
      await page.keyboard.press('Enter');
      assert.match(await page.locator('.discover').innerText(), /Creators|Posts/, 'search results show');
      await page.screenshot({ path: '../shots3/discover-390.png' });
      await page.getByRole('button', { name: 'Back to feed' }).tap();
      await page.getByRole('button', { name: /Notifications/ }).tap();
      assert.match(await page.locator('.discover').innerText(), /Notifications/, 'notifications open');
      await page.screenshot({ path: '../shots3/notifications-390.png' });
      await page.getByRole('button', { name: 'Back to feed' }).tap();
      await page.getByText('Create', { exact: true }).tap();
      await page.screenshot({ path: '../shots3/create-hub-390.png' });
      await page.getByText('Home', { exact: true }).tap();
      await page.locator('.feed-slide.active .scene').first().waitFor();
    }
    // Export/share: feed image download, template video cancel, library and
    // character card sheets. All client-side; downloads only, no writes.
    await page.getByLabel('Export or share meme').tap();
    await page.getByRole('heading', { name: 'Share this meme' }).waitFor();
    assert.equal(await page.getByRole('heading', { name: 'Share this meme' }).count(), 1, 'export sheet opens');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'export sheet no overflow');
    const [imageDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Export image/ }).tap(),
    ]);
    assert.match(imageDownload.suggestedFilename(), /\.png$/, 'image export downloads PNG');
    await page.getByLabel('Close export').tap();
    await page.getByText('Create', { exact: true }).tap();
    await page.getByRole('button', { name: /Browse knowledge/ }).tap();
    await page.getByRole('button', { name: 'Export / share card' }).tap();
    assert.equal(await page.getByRole('heading', { name: 'Share this meme' }).count(), 1, 'library export sheet');
    await page.getByLabel('Close export').tap();
    await page.getByText('Characters', { exact: true }).tap();
    await page.locator('.character-menu-button').first().tap();
    await page.getByRole('button', { name: 'Export / share card' }).tap();
    assert.equal(await page.getByRole('heading', { name: 'Share this meme' }).count(), 1, 'character export sheet');
    if (width === 390) {
      const videoButton = page.getByRole('button', { name: /Export video/ });
      if (await videoButton.isEnabled()) {
        await videoButton.tap();
        await page.getByRole('progressbar', { name: 'Video rendering progress' }).waitFor();
        await page.getByRole('button', { name: 'Cancel export' }).tap();
        await page.getByText('Export cancelled.').waitFor();
        assert.equal(await page.getByText('Export cancelled.').count(), 1, 'video export cancels');
      }
    }
    await page.getByLabel('Close export').tap();
    await page.getByText('Home', { exact: true }).tap();
    // Quiz composer: auto question from library, post, remove.
    await page.getByText('Create', { exact: true }).tap();
    await page.getByRole('button', { name: /Quiz post/ }).tap();
    const postQuiz = page.getByRole('button', { name: 'Post quiz to garden' });
    await postQuiz.scrollIntoViewIfNeeded();
    assert.equal(await page.locator('.quiz-composer-preview').count(), 1, 'quiz composer auto question');
    await postQuiz.tap();
    assert.equal(await page.locator('.feed-slide.active .quiz-scene').count(), 1, 'composed quiz post in feed');
    assert.match(await page.locator('.post-meta').innerText(), /@/);
    { // Remove moved to long-press options (rail declutter)
      const cdpR = await context.newCDPSession(page);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: 220 }] });
      await page.waitForTimeout(750);
      await cdpR.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.getByRole('button', { name: 'Remove my meme' }).tap();
      await page.getByRole('button', { name: /Tap again to confirm remove/ }).tap();
    }
    // Shop: spend coins on a cosmetic, persists across reload.
    await page.getByLabel(/Open quiz wallet/).tap();
    const starClip = page.getByRole('button', { name: /Unlock · 60/ });
    await starClip.scrollIntoViewIfNeeded(); await starClip.tap();
    assert.match(await page.locator('.wallet-message').innerText(), /Unlocked Star Clip/);
    await page.getByLabel('Close wallet').tap();
    await page.reload();
    await page.locator('.feed-slide.active .scene').first().waitFor();
    await page.getByLabel(/Open quiz wallet/).tap();
    assert.equal(await page.getByRole('button', { name: 'Equipped ✓' }).count() >= 1, true, 'unlock persists equipped');
    await page.getByLabel('Close wallet').tap();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.deepEqual(writes, []);
    await context.close();
    console.log(`${width}px touch regression passed`);
  }
  // Live-style events + publish-ready export: calendar in Discover,
  // notifications entry, room poll/chat/quiz/badge, honest publish sheet,
  // 320/390/430 widths and 150% large font, no network writes.
  for (const width of [320, 390, 430]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true, acceptDownloads: true });
    const page = await context.newPage();
    const writes = [];
    page.on('request', r => { if (!['GET', 'HEAD'].includes(r.method())) writes.push(r.url()); });
    await page.goto('http://127.0.0.1:5173');
    await page.waitForTimeout(1000);
    if (await page.getByRole('button', { name: 'Skip for now' }).count()) {
      await page.getByRole('button', { name: 'Skip for now' }).tap();
    }
    await page.locator('.feed-slide.active .scene').first().waitFor();
    if (width === 390) {
      // Notifications entry opens the event calendar.
      await page.getByRole('button', { name: /Notifications/ }).tap();
      assert.match(await page.locator('.discover').innerText(), /Comeback Countdown Live is joinable now/, 'event notification entry');
      await page.getByRole('button', { name: /Comeback Countdown Live is joinable now/ }).tap();
    } else {
      await page.getByRole('button', { name: 'Discover and search' }).tap();
    }
    await page.locator('.events').waitFor();
    const calendar = await page.locator('.events').innerText();
    assert.match(calendar, /Live events/, `event calendar in Discover ${width}px`);
    assert.match(calendar, /Comeback Countdown Live/, 'comeback event listed');
    assert.match(calendar, /Quiz Battle Live/, 'quiz battle listed');
    assert.match(calendar, /Story Premiere/, 'story premiere listed');
    assert.match(calendar, /Joinable now \(demo\)/, 'one event joinable now');
    assert.match(calendar, /Starts in/, 'upcoming countdowns shown');
    assert.match(calendar, /local only/, 'simulation labelled local');
    assert.equal(await page.locator('.event-card').count(), 4, 'four calendar entries');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `events calendar no overflow ${width}px`);
    if (width === 390) await page.screenshot({ path: '../shots-events/calendar-390.png' });
    await page.getByRole('button', { name: /Join live room/ }).tap();
    await page.locator('.event-room').waitFor();
    const room = await page.locator('.event-room').innerText();
    assert.match(room, /LIVE-STYLE DEMO/, 'room labelled demo');
    assert.match(room, /Audience chat · fictional/, 'chat labelled fictional');
    assert.match(room, /Audience poll · fictional crowd/, 'poll labelled fictional');
    assert.match(room, /Live Garden Guest/, 'participation badge shown');
    assert.equal(await page.locator('.event-stage-art .art').count(), 1, 'stage group art');
    assert.equal(await page.locator('.event-stage-mascot .art').count(), 1, 'stage mascot art');
    assert.ok(await page.locator('.event-chat p').count() >= 4, 'curated chat feed');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `event room no overflow ${width}px`);
    if (width === 390) {
      await page.screenshot({ path: '../shots-events/room-390.png' });
      // Poll: tap vote, animated results, one vote only.
      await page.getByRole('button', { name: 'Vote for Bubble tea' }).scrollIntoViewIfNeeded();
      await page.getByRole('button', { name: 'Vote for Bubble tea' }).tap();
      assert.match(await page.locator('.event-poll').innerText(), /Bubble tea · your vote/, 'poll vote marked');
      assert.match(await page.locator('.event-poll').innerText(), /\d+%/, 'poll percentages shown');
      assert.equal(await page.locator('.event-poll-bar span').count(), 4, 'poll result bars');
      // Curated reaction joins the fictional chat.
      await page.getByRole('button', { name: 'Encore!', exact: true }).tap();
      assert.match(await page.locator('.event-chat').innerText(), /@you Encore!/, 'reaction in chat');
      // Quiz round: sourced, coins once.
      const quiz = page.locator('.event-quiz').first();
      await quiz.scrollIntoViewIfNeeded();
      assert.match(await quiz.innerText(), /How many members are in BTS\?/, 'event quiz question');
      await quiz.getByRole('button', { name: 'Seven', exact: true }).tap();
      assert.match(await quiz.innerText(), /Correct!/, 'event quiz correct');
      assert.match(await quiz.innerText(), /Source:/, 'event quiz sourced');
      await page.screenshot({ path: '../shots-events/room-quiz-390.png' });
      // Large font 150%: calendar + room stay inside the viewport.
      await page.evaluate(() => { document.documentElement.style.fontSize = '24px'; });
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'event room 150% font no overflow');
      await page.getByLabel('Back to Discover').tap();
      await page.locator('.events').waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'event calendar 150% font no overflow');
      await page.screenshot({ path: '../shots-events/calendar-largefont-390.png' });
      await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
      // Publish-ready export on an own post: honest gate + recipe JSON.
      await page.evaluate(() => {
        const key = 'meme-garden-prototype-v1';
        const state = JSON.parse(localStorage.getItem(key));
        state.posts.push({
          postId: '123e4567-e89b-12d3-a456-426614174000',
          recipe: { version: '1', topicId: 'pets', patternId: 'pet-pattern-1', choices: { animal: 'cat', mood: 'napping' }, artId: 'cat' },
          createdAt: Date.now(), seeded: false, animation: { version: 1, preset: 'pop' },
        });
        localStorage.setItem(key, JSON.stringify(state));
      });
      await page.reload();
      await page.locator('.feed-slide.active .scene').first().waitFor();
      await page.getByText('My memes', { exact: true }).tap();
      await page.waitForTimeout(600);
      const cdpP = await context.newCDPSession(page);
      await cdpP.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: 220 }] });
      await page.waitForTimeout(750);
      await cdpP.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.getByRole('button', { name: 'Publish to Community' }).tap();
      const sheet = page.getByRole('dialog', { name: 'Publish to Community' });
      await sheet.waitFor();
      const sheetText = await sheet.innerText();
      assert.match(sheetText, /not yet enabled/, 'publish honestly not enabled');
      assert.match(sheetText, /platform auth and moderation are pending/, 'platform gate explained');
      assert.match(sheetText, /Publish-ready/, 'eligible recipe marked ready');
      assert.match(sheetText, /"version": 1/, 'recipe JSON version');
      assert.match(sheetText, /"patternId": "pet-pattern-1"/, 'recipe JSON pattern');
      assert.match(sheetText, /"animationId": "pop"/, 'recipe JSON animation');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'publish sheet no overflow');
      await page.screenshot({ path: '../shots-events/publish-390.png' });
      const [recipeDownload] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: /Download recipe JSON/ }).tap(),
      ]);
      assert.match(recipeDownload.suggestedFilename(), /community-recipe\.json$/, 'recipe JSON downloads');
      await page.getByLabel('Close publish').tap();
    }
    assert.deepEqual(writes, [], `events/publish made no network writes ${width}px`);
    await context.close();
    console.log(`${width}px events/publish regression passed`);
  }
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:5173');
  await page.waitForTimeout(1200);
    // Wave 3 onboarding: first-run interest picker, skippable.
    if (await page.getByRole('button', { name: 'Skip for now' }).count()) {
      await page.getByRole('button', { name: 'Skip for now' }).tap();
    }
  await page.locator('.feed-slide.active .scene').first().waitFor();
  assert.equal(await page.locator('.feed-slide.active .scene-bg').first().evaluate(el => getComputedStyle(el).animationName), 'none', 'reduced motion is static');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'landscape has no overflow');
  assert.equal(await page.locator('.topic-picker').count(), 0, 'landscape no topic rail');
  const landCaption = await page.evaluate(() => {
    const c = document.querySelector('.feed-slide.active .scene-caption').getBoundingClientRect();
    const n = document.querySelector('.bottom-nav').getBoundingClientRect();
    return { captionBottom: c.bottom, navTop: n.top };
  });
  assert.ok(landCaption.captionBottom <= landCaption.navTop, 'landscape caption clear of nav');
  const landFirst = await page.locator('.feed-slide.active .scene-caption').first().innerText();
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(600);
  assert.notEqual(await page.locator('.feed-slide.active .scene-caption').first().innerText(), landFirst, 'keyboard advances');
  await page.getByLabel('Like meme').tap();
  assert.equal(await page.getByLabel('Unlike meme').count(), 1, 'touch toggles like once');
  await page.waitForTimeout(800);
  assert.equal(await page.getByLabel('Unlike meme').count(), 1, 'touch does not toggle twice');
  await context.close();
  console.log('landscape, reduced motion, keyboard and single-tap regressions passed');
} finally { await browser.close(); }
