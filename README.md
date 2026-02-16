# PolyVerse

PolyVerse is a local-first, curated photo presentation app built with Next.js App Router + TypeScript.

## MVP Features

- Board picker home screen with defaults: Friends, Work, Family, Public
- Create/delete boards with icon selection
- Board workspace with three modes:
  - Freeform: infinite canvas style pan/zoom with draggable items
  - Galaxy: chronological constellation layout with timeline spread + connecting lines
  - Focus: fullscreen single-image viewer with keyboard/button navigation
- Local-only image import (explicitly selected files only)
- EXIF-aware `takenAt` extraction with `exifr` (fallback to import date)
- Local persistence with IndexedDB (`idb`) for:
  - boards
  - board items
  - image blobs
  - per-board mode + presentation state
- Presentation mode:
  - hides editing controls
  - blocks accidental navigation/back behavior with confirmation
  - provides deliberate hold-to-exit control
- Per-board background customization:
  - solid presets
  - two-color gradient + direction
  - custom image background stored in IndexedDB

## Stack

- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS
- Zustand
- IndexedDB via `idb`
- EXIF parsing via `exifr`

## Run

1. Install dependencies:

```bash
npm install
```

2. Start dev server:

```bash
npm run dev
```

3. Open `http://localhost:3000`

## Project Structure

- `app/page.tsx` Board picker
- `app/board/[id]/page.tsx` Board screen route
- `src/components/BoardScreenClient.tsx` Main board orchestration
- `src/components/CanvasStage.tsx` Freeform/Galaxy canvas interactions
- `src/components/FocusViewer.tsx` Focus mode viewer
- `src/components/SidePanel.tsx` Import + edit/background controls
- `src/store/useAppStore.ts` Zustand app state and persistence wiring
- `src/db/indexedDb.ts` IndexedDB schema + helpers
- `src/canvas/*` camera math, hit-testing, renderer
- `src/layout/galaxyLayout.ts` chronological spatial layout logic

## Notes / Known Limitations

- Freeform transform handles are keyboard/wheel-assisted (Shift+wheel rotate, Alt+wheel scale) rather than on-canvas handle widgets.
- Presentation mode prevents accidental navigation in-browser but is still subject to browser/system-level controls.
- Large image sets may increase memory usage because image blobs are decoded into in-memory `Image` objects for smooth canvas rendering.
