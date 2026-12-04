# KTV Studio — Desktop Karaoke App Plan

## Goal
Build a Windows/macOS Electron + React desktop karaoke application supporting YouTube Karaoke & synchronized LRC lyrics, real-time Web Audio microphone Echo/Reverb & recording, song queue management, and Fullscreen TV Stage Mode.

## Tech Stack
- **Shell**: Electron + `electron-vite` + `electron-builder` (NSIS/Portable & DMG)
- **UI**: React 19 + TypeScript + Tailwind CSS v4 + Zustand + `@phosphor-icons/react`
- **Audio**: Web Audio API (`DelayNode` Echo, procedural `ConvolverNode` Reverb, `AnalyserNode` VU meter, `MediaRecorder` local `.webm` export)

## Tasks
- [x] Task 1: Scaffold Electron + React + Tailwind v4 project config (`package.json`, `electron.vite.config.ts`, `tsconfig*.json`, `electron-builder.yml`) → Verify: `npm.cmd install` completes cleanly
- [x] Task 2: Author `DESIGN.md` tokens & rationale → Verify: `DESIGN.md` exists at project root
- [x] Task 3: Build Electron Main & Preload IPC (`src/main/index.ts`, `src/preload/index.ts`, `src/preload/index.d.ts`) with YouTube Referer fix, YouTube search scraper, local audio/LRC file picker, fullscreen toggle, and recordings persistence → Verify: `npm.cmd run typecheck:node` passes
- [x] Task 4: Build Web Audio Vocal Engine (`src/renderer/src/audio/vocalEngine.ts`) with mic selection, Echo, Reverb, Mic/Music gain, VU meter, and MediaRecorder → Verify: Real-time audio graph initializes and records cleanly
- [x] Task 5: Build LRC parser, curated demo catalog (with synthesized demo beat + LRC lyrics & curated YouTube karaoke songs), and Zustand store (`src/renderer/src/store/useKaraokeStore.ts`) → Verify: Queue add/reorder/priority/next works
- [x] Task 6: Build Karaoke Stage UI (YouTube IFrame player, LRC synced lyric renderer with progressive highlight, audio-reactive Canvas stage backdrops, Fullscreen TV mode with auto-hiding HUD) → Verify: Both YouTube and LRC modes render & switch smoothly
- [x] Task 7: Build Vocal Console Strip, Queue/Catalog/Recordings Studio Dock, and Recordings playback/export → Verify: All controls wired and responsive
- [x] Task 8: Run `npm.cmd run build` (TypeScript + Vite main/preload/renderer) and launch Electron verification → Verify: Zero build errors, Electron window opens cleanly

## Done When
- [x] `npm.cmd run build` passes with 0 errors
- [x] App launches in Electron with YouTube Karaoke, LRC demo/upload, Mic Echo/Reverb, Recording, Queue, and Fullscreen TV Mode working
