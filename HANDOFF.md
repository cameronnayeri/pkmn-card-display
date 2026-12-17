# Card frame builder: handoff

Dec 14, 2026, updated after the fifth session, which replaced the snap-on prongs with the A5 latch and made snap-on the default. Written so a new chat can pick the project up cold. Read this first, then `FABLE_REVIEW.md` (the UI and quality-of-life review) for the proposals still open, then `FABLE_BRIEF.md` if you need the full feature tour.

## Where things are

| What | Where |
| --- | --- |
| Repo | `cameronnayeri/pkmn-card-display`, branch `main` |
| Live site | GitHub Pages from the repo root: https://cameronnayeri.github.io/pkmn-card-display/ (rebuilds on every push to `main`) |
| Claude artifact | https://claude.ai/artifact/LoouM3i1hhEFd84xqbbbjD (same build; publish `build/artifact.html` to this URL to update it, passing the URL so it keeps its link) |
| Review | `FABLE_REVIEW.md`, merged into `main`. Its top five and the three known bugs are built (see below). |
| Before the review | Branch `v1-pre-review` holds the build exactly as it was before any review work (commit `1a7fa66`). |
| App source | `app/index.html` (about 1,600 lines: HTML, CSS and one ES module) plus `app/lib/` (three.js 0.160, OrbitControls, manifold-3d 3.5.4 JS and WASM) |
| Built app | `index.html` at the root (full page) and `build/artifact.html` (same page without the document shell, for the artifact) |

## Who it's for and the rules

Cameron, a graphic designer, prints on a Bambu Lab P1S (256 × 256 bed) in PLA. He displays sleeved Pokémon cards (66 × 91 single sleeves) on a wall.

Physical rules, all non-negotiable:
- The card is never bent.
- No magnets, glass, acrylic, glue, filament pins or small fiddly parts. Print-in-place where possible; two-part snap and slide fronts are fine.
- No supports anywhere: no floating islands and no unsupported cantilevers. Check with `tools/layers_strict.py`.
- The front stays clean: grip points hide under lips.

UI rules:
- Hyper-minimal, "HTML and CSS" feel, dark mode, Switzer font (embedded as base64), sentence case, thin gray lines, one light accent for active states. An earlier loud design system (uppercase, hatching, corner brackets, custom cursor, colored sections) was rejected.
- On a laptop the page never scrolls; only the right panel does.
- No em dashes anywhere, in UI text, docs or commit messages.

Platform rules:
- One self-contained file. The artifact sandbox loads scripts only from a few CDNs and fonts only from Google Fonts, and may block requests to outside sites. That is why the libraries, the WASM and the font are all embedded.
- Downloads inside Claude go through the artifact `downloads` capability (declared on the artifact; leave `capabilities` out on republish to keep it), with a plain browser download as the fallback.

## How to work on it

```
npm install                      # esbuild for the build, playwright for tests
python3 build/build.py           # writes index.html and build/artifact.html
cd tests && node ui2.js          # each test is a standalone script run from tests/
```

- Edit `app/index.html` only. Never edit `index.html` or `build/artifact.html` by hand.
- `build.py` finds the module script by looking for the importmap line followed by `<script type="module">`, and swaps `Module().then(` for a version with the embedded WASM. Keep those markers intact.
- Tests serve the root `index.html` and mock TCGdex with stand-in images from `tests/art/`. The useful ones: `review` (the review's top five, prints ok or FAIL per check), `saved` (named frames, undo after load, images after reload, export and import; ok or FAIL), `ui2` (layout, no page scroll), `fit` (downloads), `search`, `dnd`, `bench`, `scene`, `light`, `holo`, `holo2`, `snap` (snap geometry), `labels` (engraved codes, exports zips to check). Each prints `ERRS []` when the page threw nothing. Card controls live in tabs now, so tests click `#pt_cards`, `#pt_look` or `#pt_print` first.
- Print file parity: `node tests/parity.js <page.html> <outdir>` exports six fixed walls; `python3 tools/parity.py <dirA> <dirB>` compares the geometry (STL contents and plate meshes, ignoring names). Run it against a build of `v1-pre-review` whenever export code changes. As of this session all six match.
- Print checks on an exported zip: `python3 tools/layers_strict.py file.zip` (no output under FLOATING or cantilever means good) and a trimesh watertight check.
- Debug hooks in the page: `window.__cf` has `model` (the preview build, labels off), `full()` (promise of the labelled build), `P()`, `set(k,v)`, `undo()`, `redo()`, `commit()`, `hist()`, `tab(name)`, `ptab()`, `sel()`, `art()`, `bench()`, `open()`, `edited()`, `pops()` (scene rebuild count), `pack(parts)`, `interfere()`, `frameFit(edge)`, `snapTest()`, `degen()`; `window.__cardXY(i)` gives a card's screen position.
- Commits so far are authored as "Claude <noreply@anthropic.com>". Push to `main`, then republish the artifact.

## What the app does today

- **Frame design:** card presets, grid, gaps, flat border (a mat-like band), four mechanisms (snap-on with the A5 latch as the default, slide-lock, drop-down print-in-place hinge, tilt-out), bed-sized splitting joined by bowtie keys, keyhole hangers, an optional outer frame that locks into the edge key sockets, and engraved matching codes on strip tongues and grid sockets.
- **Fit and calibration:**
  - Key fit presets: snug 0.15 and tight 0.20 (from Cameron's printed key test), plus custom.
  - Snap catch, default 0.25.
  - Fit clearance, default 0.15.
  - **Fit tests** download: keys 00 to 35, plus three snap-on latch pairs 40, 50 and 60.
- **Panel:** four tabs, Frame, Cards, Look and Print, remembered between visits; keys 1 to 4 switch them. Redraws keep keyboard focus on the control you used.
- **Card art:** upload, TCGdex search, drop files on a card on the model, a slot grid that mirrors the wall, per-card holo. A click selects a card (grid or model, Cards tab only) and opens an inspector (holo, To bench, Replace, Swap); new art goes to the selected card, then selection moves to the next empty card. Cards keep row and column when the grid changes; cards that fall off go to the bench. On the model, dragging a card moves it only in the Cards tab; in the other tabs every drag orbits.
- **Bench:** its own row under the 3D view, shown when it holds cards or during a drag, with Clear bench. Set-aside cards loose on the stage still exist.
- **Undo and redo:** 50 steps of settings and card lists, Ctrl or Cmd+Z, Shift+Z or Y, buttons in the top bar. Destructive actions (load, reset, clear wall, clear bench, delete) show Undo in the status line at the bottom left of the stage; deleting a saved item has its own Undo there.
- **Readout:** wall size, pieces, plates, grams of PLA, and cost at $17.50 per kg (`PLA_PER_KG`).
- **Checks that fix (F2):** a check that names a setting carries its id and, when there is one, the value that clears it (several gap checks combine into one value). Failing checks get a button in the Checks tab, and the first red one gets a button beside the flag in the readout. A button sets the value (with Undo) or opens the right tab and focuses the control. Controls named by a check get a red or amber dot, and red ones show the message underneath.
- **Collection wall:** a Collection view (top bar) shows every saved frame in 3D at true scale on one wall, built from its saved settings, colors, sleeves and art (holo is off there). Drag frames; they snap to other frames' edges and centres, to the wall edges, and to an even gap (Alt drags without snapping). Wall width, height, color and gap are set in the bar along the top; Arrange lays frames out in rows; Fit reframes; wheel zooms and dragging the wall pans; a Frames list hides frames. Totals show footprint in mm and inches, grams and cost. Layout is kept in localStorage `cardframe.collection` (positions in mm from the wall's bottom-left).
- **Binder (card catalogue):** a Binder view (top bar) for favorite, owned and wanted cards. It hides the settings panel and fills the stage.
  - Add: search TCGdex in the Add cards panel and mark results with one click (star, check, heart); set, number and rarity fill in from TCGdex afterwards. Add your own images too (they go to Owned).
  - Browse: Grid or Pages (nine-pocket binder pages, two to a spread, with a page turn); filter by All, Favorites, Owned, Wanted, Not on a wall; search across name, set, rarity, tags and notes; sort by recent, name, set and number, or rarity. Cards tilt and shine under the pointer; holo rarities get a rainbow sheen.
  - Details drawer: list toggles, Got it (wanted to owned, with confetti), copies, condition, kept in, paid, tags, notes, Put on the wall, where the card sits on saved walls, previous and next.
  - Bulk: Shift-click to select, then mark, tag or remove together.
  - Keyboard: / filter, F O W toggle lists, G got it, Enter details, Delete remove, arrows move, Esc closes, Ctrl or Cmd+Z undoes binder changes (its own history).
  - Export as JSON (with own images) or CSV; Import merges and keeps the newer version of each card.
  - In the builder's Cards tab, From binder shows Owned, Favorites or Wanted cards to click or drag onto the wall.
  - Data: IndexedDB store `cards` (keyPath `uid`), version 3 of the `cardframe` database. Sync-ready by four rules: random uids, `updated` on every change, soft deletes (`deleted` set, never erased), and only the `CAT` module touches storage. `CAT.merge(records)` already does newest-wins merging, which is what a sync would call. Images the binder uses are kept by the image clean-up.
- **Install helper:** a printed template for marking screw holes, in the Print tab (section Install helper). Code: `installSpec`, `helperLayout`, `helperParts`, `helperSVG`, `helperHTML`, `runHelper`; constants in `HELP`.
  - One pencil hole per top-row keyhole (the same panels and columns the app counts as screws), placed where the screw sits once the wall hangs: 8.5 mm above the round entry, at the top of the slot. Holes are 2.5 mm with a 45° cone to 6 mm on the face, so a pencil tip centres itself.
  - The top edge is the top of the finished wall (frame and border included). A V notch on the top edge marks the wall's middle; small ticks on the bottom edge sit under each hole.
  - It spans only the holes, 15 mm past the outer two, not the whole wall. Height is at least 30 mm.
  - Versions (`P.helper`, a look setting so it never rebuilds the wall): Flat (3 mm plate; level it against the top edge) or Level ledge (a 20 mm shelf flush with the top edge, with gussets underneath, to rest a spirit level on).
  - Longer than the bed: splits halfway between holes, joined by bowtie keys from the wall side (same fit as the wall's keys), pieces engraved 1, 2, 3 from the left.
  - Download is a zip of 3MF plates, STLs and a README with the steps and the measurements for a tape measure. Keyholes off shows a note instead.
  - Kind `helper` in `KIND_ORDER`; `window.__cf.helper()` returns the layout for tests (`tests/helper.js`).
  - Checked: every piece is one watertight body; strict layer scans show no floating or cantilever regions. Split pieces have the usual key socket roof as a 6.7 mm bridge, same as the wall's backers. Not printed yet.
- **Phone (M1):** under 820 px wide: a one-row top bar with a view menu, camera and Play buttons on the canvas, the readout folded into one line that opens on tap, the panel tabs in a bar at the bottom, and Download inside the Print tab.
- **Look and scene:**
  - Body and frame filament colors with per-part overrides.
  - Sleeves: glossy, matte or none.
  - Holo: off by default, nine foil patterns, Auto by rarity and era.
  - Six lighting presets, wall or floating, any backdrop color.
- **Saving:** the open wall is a named frame. Its name sits in the top bar with Saved, Edited or Not saved; Ctrl or Cmd+S saves over it. The menu behind the name has Save, Save as new, Save as preset, the saved list, Make default, Use factory default, Reset to defaults, Export and Import. Card images live once each in IndexedDB (store `images`, keyed by a SHA-256 of the image); the wall, bench and saved frames keep only ids, so 40 or more cards survive a reload. Old inline images migrate on first load. Export includes the images; import accepts the old and new formats. Unused images are cleaned up at startup. Saved frames carry a small Front view thumbnail (S4), shown in the menu.
- **Preview speed:** the preview builds without engraved labels (about 30 ms for a 12 × 12 framed wall in the test machine, against about 1.1 s labelled). The labelled build is made when Plates or Parts opens or on download, and cached until a geometry setting changes. Color, lighting and backdrop changes update the scene in place.
- **Export:** a zip with one 3MF per plate (named by contents), one STL per unique part, `wall_map.svg` (the wall from the back at true size, so it prints 1:1: every piece with its name, the frame strip codes, keys and keyholes; also shown in the Parts tab), and a README with steps, the PLA estimate and a filament color for each plate. Pieces are named by where they go and the codes beside their sockets, for example "Backer 1×1, top left (T1 L1)" and "Backer 1×1, middle"; frame strip names carry their tongue codes, so no two files share a name.

## Physical status

- **Bowtie keys:** printed and tested. 15 is snug and 20 is tight; those are now the presets.
- **Snap-on (default mechanism):** the bridge-beam latch, concept A5 from `SNAP_A5_HANDOFF.md`. The earlier prongs (a thin post with a diamond catch that bent to pass the slot) all snapped at the first layer line above the plate, because a front prints face down and bending a standing post pulls its layers apart. Cameron printed three replacement concepts and A5 won clearly; the others either never clicked in or never came apart.
  - Two thick posts with 45° flares hold a 0.8 × 18 mm beam that prints as a bridge; a diamond catch on its middle 5 mm passes a 45° ledge in the backer by bowing the beam sideways, within its layers.
  - Four latches per card: two on the top edge and two on the bottom, mirrored, centred between the cell edge and the mid-edge key socket (`latchXs()`). A cell needs 25.9 mm each side of the socket, so cards narrower than about 63 mm pitch get a red check with a fix.
  - Shipped exactly as tested, with one CAD-only change: the post holes in the backer go 0.02 mm deeper than the pocket, because two floors at the same height left a duplicate face and the backer was not watertight.
  - Snap catch defaults to 0.50 (range 0.3 to 0.7). Fit tests carry three 32 × 34 mm latch pairs at 0.40, 0.50 and 0.60, one latch per edge, exactly the tested coupon.
  - Checked: the coupon's overlap by lift matches the tested numbers (0 at 0 and 0.3 mm, 1.27 at 0.6, 2.6 at 1.5 to 2.0, 0.25 at 3.0, 0 at 3.6); a 1×1 panel reads double. Strict layer scans show no floating or cantilever regions; the only new bridges are the 18 mm beams on the fronts. Every front and backer is one watertight body.
  - Not printed yet in a full frame. A real front has four latches, so it takes about twice the push of the test coupon. If that is too stiff, one latch per edge on frames without keys is an easy follow-up.
  - Old snap-on fronts and backers must be reprinted; the slot shape changed completely.
- **Engravings:** now one layer deep (follows Layer height, clamped 0.1 to 0.3 mm). Cameron asked for them as light marks. If they read too faint on a smooth plate, two layers is the fallback.
- **Not printed yet:** the install helper, the outer frame, the flat border, the tilt-out holder split, the drop-down hinge at current settings, and a full snap-on frame with the A5 latch.

## Known issues

The three bugs the review found are fixed: duplicate STL names (strip names now carry their codes, and the export makes any repeated name unique), plate titles (titled by contents), and empty plates from a part larger than the bed (the packer skips it and the bed check reports it). The exact review setting that caused the crash could not be reproduced, so the fix is tested directly with an oversized part.

Still open:
- TCGdex search has only been tested against mocked responses. It is untested from inside the Claude artifact sandbox, which may block it. GitHub Pages should work.
- Export of saved items as `.json` through the artifact `downloads` capability is untested inside Claude.
- IndexedDB inside the artifact sandbox is untested for images. If it fails, images fall back to the old inline storage and the status line says so.
- A batch of images added while a card is selected follows the selection, so clicking another card mid-batch redirects the rest. Probably fine; worth watching.

## The review: what is built and what is next

Built in session 2 (the review's top five, plus the bugs): D1, F1 with S2, C1 to C3, L1 with L3, L4 and A1, S3 and S1. Smaller pieces that came along: part of F4 (one status line, though download messages stay under the download button), part of C4 (the Bench panel section is gone; set-aside cards remain), part of C7 (per-card holo is in the inspector, its pattern menu says Auto), C6's progress line, and the README spacing from E5.

Cameron approved these UI calls for when they are built: the bench as its own row (done), hover outlines on cards (done), dimension lines in Front view (D4, off by default) and a red dot on failing controls (F2). He chose to skip E4 (one Bambu Studio project 3MF) until it can be tested in Bambu Studio.

Built in session 3: F2, E1, M1, S4 (thumbnails only; rename in place and duplicate are not built) and Cameron's collection wall. Print files still match `v1-pre-review` geometry; only file names changed.

Still open from the review: L2, L5, L6, C4, C5, C8, D2 to D5 (D4 dimension lines is approved), E2, E3, E5 (the rest), E6, the rest of S4, F3, F5, M2, M3, A2 to A4.

Cameron's own ideas for later:
- **Binder, paused:** drag and drop to rearrange cards in the binder, a choice of binder layouts, and several binders in different colors on a binder shelf.
- **Card catalogue:** built as the Binder (session 4, see below). Next for it: a hosted database for syncing between devices (Supabase is the likely pick); ask before adding it.

## Session history, briefly

1. **First design** bent the card to load it, which was rejected. Four no-bend concepts followed; magnets were ruled out.
2. **Built the web app:** parameters, 3D preview, bed splitting, plates, 3MF and STL export, and test modules for each mechanism.
3. **Print-in-place and clean front:** the hinge became print-in-place and the tilt-out became a snap-together holder. Hidden grip pockets replaced visible notches.
4. **Supports pass:** strict layer scans removed every floating part and cantilever.
5. **Joining and framing:** bowtie key fit test, outer frame and flat border.
6. **Sharing:** the single-file build (to work on shared links), the self-hosted copy, then the repo and GitHub Pages.
7. **Restyles:** first to Cameron's earlier design system, then to the current minimal Switzer look.
8. **Card planning:** card art, search, drag and drop, the bench, holo patterns, lighting, and saved frames and presets.
9. **Late fixes:** the snap-on redesign and fit tests, and the engraved matching codes (now one layer deep).
10. **Review build (session 2):** saved the pre-review build to `v1-pre-review`, merged the review, built its top five and the three bugs, added the PLA cost. Print files checked identical to v1 with `parity.js`.
11. **Second round (session 3):** F2, E1, M1, S4 thumbnails and the collection wall. The 3D frame construction was factored into `frameGroup()` so the collection can build any saved frame with its own materials.
12. **Binder (session 4):** the card catalogue, local first and sync-ready. The 3D view now stops rendering while it is hidden.
13. **A5 snap latch (session 5):** replaced the snap-on prongs with the bridge-beam latch from `SNAP_A5_HANDOFF.md` and made snap-on the default. Cameron paused binder drag and drop, binder layouts and a shelf of colored binders for later.
14. **Install helper (session 5):** a printed template for marking the screw holes, flat or with a level ledge.
