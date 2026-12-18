# Public Humiliation — Ask One Question (15-Shot 9:16 Reel, EN + ES)

Audio-first, 15-shot 9:16 editorial vector motion-graphics explainer built with **HTML5 Canvas 2D + Playwright Chromium + Python (`edge-tts`, `faster-whisper`, procedural SFX) + FFmpeg** on GitHub Actions.

## Pipeline
- **`config/shots.json`**: Single source of truth for all 15 EN + ES shots, camera moves, visual metaphors, and SFX cues.
- **`scripts/generate_audio.py`**: Per-shot varied-cadence TTS + `faster-whisper` word alignment + procedural SFX mix (`gold_ding`, `pop_bubble`, `chess_slide`, `gavel_hit`, `glass_crack`, `stamp_slam`, `clock_ticks`, `sub_drop`).
- **`src/`**: Layered vector characters (`characters.js`), dark bookshelf study / courtroom / chessboard / glass-crack / ring-timer environments (`environments.js`), and deterministic 15-shot timeline + top-band captions (`scenes.js`).
- **`scripts/render_video.js`**: Streams lossless PNG frames from Playwright Chromium directly into FFmpeg (`image2pipe`, CRF 16).

## Run on GitHub
1. Extract `public-humiliation-question-reel.zip` using 7-Zip / WinRAR / `unzip` and push via `git push`.
2. Open **Actions → Render Public Humiliation Question Reel (EN + ES) → Run workflow**.
3. Run **`preview_stills`** first (~45s, 8 hero PNGs) to inspect visual quality, then switch `quality` to **`hd`** (`1080×1920`) and `languages` to **`both`**.
