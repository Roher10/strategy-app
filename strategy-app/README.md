# Personal Investment Strategy

A self-contained web app — pure HTML/CSS/JS, no build step, fully PWA-enabled.

## Deploy to Vercel (drag-and-drop, ~60 seconds)

1. Go to **https://vercel.com/new**
2. If you don't see a drag-and-drop option immediately, click "Browse all templates" or just drag the folder onto the page. (You can also use the Vercel CLI: `npx vercel` from this folder.)
3. Drag this entire folder (`strategy-app`) onto the upload area
4. Vercel will detect it as a static site automatically — no framework presets needed
5. Click **Deploy**
6. You'll get a live URL like `strategy-app-xxxx.vercel.app`

## Install on phone (after deploying)

1. Open the deployed URL on your phone (Safari on iOS, Chrome on Android)
2. **iOS**: tap Share → Add to Home Screen
3. **Android**: tap menu → Install app
4. The app will launch full-screen with no browser chrome, like a native app

## What's included

- `index.html` — main page
- `styles.css` — design tokens, light/dark mode, responsive
- `app.js` — strategy engine + persistent settings via localStorage
- `manifest.json` — PWA install metadata
- `sw.js` — service worker for offline support and instant loads
- `icons/` — home-screen icons (192px and 512px)

## Editing

Everything is plain text. Open in any editor, tweak, redeploy by drag-and-drop again.

The strategy logic lives in the `compute()` function in `app.js` — that's where allocation rules, theme tilts, and the metric formulas are defined. Adjust the coefficients to taste.

## Running locally

```bash
# Any static server works, for example:
python3 -m http.server 8000
# then open http://localhost:8000
```

Note: service workers only register over HTTPS or localhost, so PWA install testing needs a real deployment or a local HTTPS setup.
