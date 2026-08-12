# App icons

`icon.svg` is the source mark. The manifest (`public/manifest.json`) and
`apple-touch-icon` meta tag reference PNG raster files that aren't checked in
(binary assets aren't something this scaffold generates) — produce them once
before your first deploy:

```bash
npx pwa-asset-generator public/icons/icon.svg public/icons \
  --background "#0f172a" \
  --icon-only \
  --favicon \
  --maskable
```

That fills in the required files:

- `icon-192.png`, `icon-512.png` (any purpose)
- `icon-maskable-192.png`, `icon-maskable-512.png` (maskable, safe-zone padded)
- `shortcut-checkin.png`, `shortcut-leave.png`, `shortcut-history.png` (96×96 — copy/rename any generated 96px output, or export manually)
- `apple-touch-icon.png` (180×180, referenced from `src/app/layout.tsx`)

Without these, the manifest is still valid JSON and the app installs, but
Android/iOS "Add to Home Screen" will show a blank/default icon.
