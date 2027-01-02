# Meme Garden

A client-only garden of animated, choice-built memes, with a local-only sourced K-pop knowledge library (facts, quizzes, trivia and fictional fan jokes in `content/kpop-library.v1.json`; every fact/quiz/trivia record cites an official source page). CapCut-style post templates are versioned animated scenes (conversations, group chat, duet, quiz battle, reveals) with cast slots substituted from the celebrity fan-art library, pet/topic art, or My characters; dialogue is curated fictional fan-POV lines, and posted template memes store an immutable cast/line snapshot with Remix support. Posts, likes and preset replies stay in local storage. My characters is a private local artifact library: original stylized characters built from curated presets (no typed names or uploads), saved only in this browser/PWA on this device, reusable across topics; posts store an immutable snapshot of the character recipe so editing or deleting a character never changes earlier posts. Run `pnpm dev`, `pnpm test`, `node src/content.test.mjs`, and `pnpm build`. For touch browser regressions, install Playwright Chromium (`pnpm --filter @meme-garden/web exec playwright install chromium`), start the dev server on port 5173, then run `pnpm --filter @meme-garden/web test:browser`.

Issue #3 interaction references: [TikTok For You feed](https://support.tiktok.com/en/getting-started/for-you/test-for-you), [recommendations and interests](https://support.tiktok.com/en/using-tiktok/exploring-videos/how-tiktok-recommends-content), [editing tools and overlays](https://newsroom.tiktok.com/inspiring-creativity-with-our-new-editing-tools?lang=en-ZA), and [vertical format](https://newsroom.tiktok.com/5-tips-for-tiktok-creators/?lang=en). The garden uses original artwork, local ordering and topic filters; it has no recommendation service or audio. Normal direct pushes to main use the existing release process.


## Export / share

Any meme — feed post, template scene, library card or character card — can be
exported entirely on-device from the Share button: a 1080×1920 PNG image, or an
animated MP4/WebM video (canvas capture + MediaRecorder, with the attached
PGS Music Library clip mixed in when selected). The Web Share API is used where
supported, with download fallback; copy-link shares the app URL. Nothing is
uploaded. Exports keep the “Fictional fan scene · fan art” label, a Meme Garden
watermark, and the music credit when a clip is attached. Browsers without
MediaRecorder/canvas capture (older iOS Safari) get image export with clear copy.
