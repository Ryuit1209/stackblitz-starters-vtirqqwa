# Validation notes — v8.6.0

Validation performed in the generation environment:

- TypeScript typecheck and Vite production build pass.
- Main drawer declares the flat `photo` renderer; the previous CSS 3D camera and item depth planes are not used.
- All 12 item types have separate 1254px transparent PNG assets for drawer and tray views (24 files total).
- Drawer assets use a straight-overhead resting pose; tray and new-item views preserve the original product-photo pose.
- All 24 PNGs have a readable alpha channel and were copied byte-for-byte into the production build.
- All 6 drawer themes have optimized 768px straight-overhead empty-drawer photo assets.
- Main board, storage tray and new-item introduction use the same realistic item component with an explicit `drawer` or `tray` view.
- Visual rotation remains inside the image layer, so logical left/top/width/height hit areas do not rotate or change.
- The 24 item photos plus 6 drawer photos are included in the v8.6 PWA application shell for offline play.
- 500 generated stages inspected programmatically.
- Exactly 500 level definitions are produced.
- No generated physical pile exceeds 5 objects.
- All generated item counts remain divisible into triples by type.
- Every item has a valid drawer index for its stage.
- Safe-sequence simulation succeeds on 500 / 500 stages without tray overflow.
- The safe path never needs more than 3 active tray slots before a triple resolves.
- New-item milestone stages (31, 61, 91 ... 271) explicitly contain the newly unlocked item.
- Level 41 actually contains a 4-object pile; Level 81 actually contains a 5-object pile.
- Time-star thresholds are generated per-stage from item groups, depth, drawer count, difficulty and archetype.
- League simulation check confirms a new player no longer jumps through most of the table after one or two 3-star clears; idle AI scoring can push the player back down over time.
- All 22 divisions across 8 league families have a tier definition and a dedicated family emblem treatment.
- AI behavior remains independent of the user's live score: changing only the user score does not change any bot score.
- Average bot target scores rise from Iron through Challenger.
- Average stage difficulty and item load rise across early, middle, late and final 50-stage bands.
- Family ranking simulation produces exactly 2 real players + 48 unchanged AI bots = 50 entries.
- The current device and the other family member are separately identified in the shared ranking.
- Family star submissions are idempotent per stage: only a better 1–3 star result adds the difference.
- Database tables have no direct browser table permissions; authenticated family RPCs enforce membership and a two-person limit.
- Anonymous sessions, 6-character invite codes, 15-second polling and an offline pending-score queue are included.
- The dresser-opening callback is stored in a ref, so 200ms parent renders cannot restart its completion timer.
- Every dresser opening has a visible `바로 열기` escape hatch, and tutorial play timing stays paused during the opening.

The family network path still requires the one-time database setup in `FAMILY-ONLINE-SETUP.md`; without environment variables, the ordinary offline game and personal AI league continue to work.
