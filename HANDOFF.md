# Card frame builder: handoff

Dec 14, 2026. The state of the project at the end of the first long build session, written so a new chat can pick it up cold. Read this first, then `FABLE_REVIEW.md` (the UI and quality-of-life review), then `FABLE_BRIEF.md` if you need the full feature tour.

## Where things are

| What | Where |
| --- | --- |
| Repo | `cameronnayeri/pkmn-card-display`, branch `main` |
| Live site | GitHub Pages from the repo root: https://cameronnayeri.github.io/pkmn-card-display/ (rebuilds on every push to `main`) |
| Claude artifact | https://claude.ai/artifact/LoouM3i1hhEFd84xqbbbjD (same build; publish `build/artifact.html` to this URL to update it, passing the URL so it keeps its link) |
| Review | `FABLE_REVIEW.md`, on branch `fable-review` (pull request #1, not merged yet). This handoff sits next to it on that branch. |
| App source | `app/index.html` (about 1,400 lines: HTML, CSS and one ES module) plus `app/lib/` (three.js 0.160, OrbitControls, manifold-3d 3.5.4 JS and WASM) |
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
- Tests serve the root `index.html` and mock TCGdex with stand-in images from `tests/art/`. The useful ones: `ui2` (layout, no page scroll), `fit` (downloads), `search`, `dnd`, `bench`, `scene`, `light`, `saved`, `holo`, `holo2`, `snap` (snap geometry), `labels` (engraved codes, exports zips to check). Each prints `ERRS []` when the page threw nothing.
- Print checks on an exported zip: `python3 tools/layers_strict.py file.zip` (no output under FLOATING or cantilever means good) and a trimesh watertight check.
- Debug hooks in the page: `window.__cf` has `model`, `P()`, `set(k,v)`, `interfere()`, `frameFit(edge)`, `snapTest()`, `degen()`; `window.__cardXY(i)` gives a card's screen position.
- Commits so far are authored as "Claude <noreply@anthropic.com>". Push to `main`, then republish the artifact.

## What the app does today

- **Frame design:** card presets, grid, gaps, flat border (a mat-like band), four mechanisms (slide-lock, snap-on, drop-down print-in-place hinge, tilt-out), bed-sized splitting joined by bowtie keys, keyhole hangers, an optional outer frame that locks into the edge key sockets, and engraved matching codes on strip tongues and grid sockets.
- **Fit and calibration:**
  - Key fit presets: snug 0.15 and tight 0.20 (from Cameron's printed key test), plus custom.
  - Snap catch, default 0.25.
  - Fit clearance, default 0.15.
  - **Fit tests** download: keys 00 to 35, plus five snap-on pairs 15 to 55.
- **Card art:** upload, drag and drop onto the model, TCGdex search, a slot grid that mirrors the wall, a bench for cards off the wall, set-aside cards loose on the stage, per-card holo.
- **Look and scene:**
  - Body and frame filament colors with per-part overrides.
  - Sleeves: glossy, matte or none.
  - Holo: off by default, nine foil patterns, Auto by rarity and era.
  - Six lighting presets, wall or floating, any backdrop color.
- **Saving:** frames and presets in IndexedDB, a personal default, export and import as JSON.
- **Export:** a zip with one 3MF per plate, one STL per unique part, and a README with steps and a filament color for each plate.

## Physical status

- **Bowtie keys:** printed and tested. 15 is snug and 20 is tight; those are now the presets.
- **Snap-on:** the first printed snap-on module was far too tight. The cause was in the geometry: the catch was widest at the tip with no lead-in, on a short stiff post with no room to bend. It is redesigned:
  - 5 mm long, 1.0 mm thin post.
  - Diamond catch: long ramp in, 45° ramp out.
  - Relief gap behind the post.
  - New **Snap catch** setting.

  The snap fit test pairs have been generated but not printed yet. Old snap-on fronts and backers must be reprinted because the slot shape changed.
- **Engravings:** now one layer deep (follows Layer height, clamped 0.1 to 0.3 mm). Cameron asked for them as light marks. If they read too faint on a smooth plate, two layers is the fallback.
- **Not printed yet:** the outer frame, the flat border, the tilt-out holder split, the drop-down hinge at current settings, and the new snap geometry.

## Known bugs (fix these first)

From `FABLE_REVIEW.md`, verified by its testing:

1. **Duplicate STL file names lose files.** With the outer frame and labels on, two different strips can share a name (for example two "Frame top strip, 174 mm" with different engraved codes). The zip holds both, but unzipping keeps one. The fix: put the tongue codes in the part name (for example "Frame top strip T1 T2, 174 mm"). The per-plate 3MF files are complete.
2. **Plate titles name only the first part,** and that text becomes the 3MF file name and the README line.
3. **A part too large for the bed can leave an empty plate** and crash the plate view (seen with tilt-out and a 160 mm card). Skip empty plates and let the bed-size check report it.

Also known from this session:
- With labels on, every edge piece is a unique part, which makes rebuilds slow on big framed walls. Fable's D1 (build the preview without labels, add them on export) is the fix.
- Card art lives as data URLs in localStorage and fills up around 30 cards (Fable's S3).
- TCGdex search has only been tested against mocked responses. It is untested from inside the Claude artifact sandbox, which may block it. The page shows a message if it can't reach the site, and GitHub Pages should work.
- Export of saved items as `.json` through the artifact `downloads` capability is untested inside Claude.

## The review and what to do next

`FABLE_REVIEW.md` proposes about 40 changes, grouped as layout, card planning, design controls, export, saving, feedback, mobile and accessibility. Its top five, in build order:

1. **D1:** build the preview without engraved labels (4 to 30 times faster rebuilds on framed walls), and fix the duplicate file names in the same pass.
2. **F1 and S2:** undo and redo, so destructive actions are safe.
3. **C1 to C3:** the card selection model. A click only selects, new art goes to the selected card, and cards keep their row and column when the grid changes.
4. **L1, with L3, L4 and A1:** split the panel into four tabs (Frame, Cards, Look, Print), give the bench its own row, make orbit and card dragging distinct, and stop rebuilding the whole panel on every change.
5. **S3 and S1:** move card art to IndexedDB, and treat the open wall as a named frame.

Cameron has not yet said which of these he wants. Ask before starting anything large, but the three known bugs above are safe to fix right away.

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
