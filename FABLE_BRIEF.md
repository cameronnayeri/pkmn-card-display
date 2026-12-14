# Card frame builder: project brief for review

This brief is for a reviewer (Fable) going over the whole project and proposing UI and quality-of-life improvements. It explains what the app is for, who uses it, what it does today, how it is built, the constraints any change has to respect, and the rough edges already known. The ask is at the end.

## 1. What this is

A browser app for designing modular, 3D printed wall frames that display sleeved trading cards (mostly Pokémon) with no glass or acrylic. The user sets card size, grid and spacing, picks a loading mechanism, previews the wall in 3D with real card art and filament colors, and downloads print-ready 3MF and STL files that are already split to fit the printer bed.

- Live: `index.html` at the repo root (GitHub Pages), and a published Claude artifact of the same build.
- Owner: Cameron, a graphic designer (environmental graphics and wayfinding) who prints on a Bambu Lab P1S (256 × 256 mm bed) in PLA. He is technical and comfortable with CAD-style tools, and he plans and arranges card collections on the wall before printing.

## 2. Hard constraints (any proposal must respect these)

Physical design:
- The card is never bent, at any point in loading or unloading.
- No magnets, no glass or acrylic, no glue, no filament pins, no small fiddly assembly pieces. Print-in-place wherever possible. Two-part snap or slide fronts are acceptable.
- Every part prints with no supports: no floating islands and no unsupported cantilevers. Bridges are fine. `tools/layers_strict.py` checks this.
- The front of the wall stays as clean and flat as possible. Grip points hide under lips, not as visible notches.

UI direction (from the owner):
- Hyper-minimal, "HTML and CSS" feel. Dark mode. Switzer font. Normal sentence case, quiet thin gray borders, one light accent for active states. An earlier, louder design system (uppercase, hatching, corner brackets, custom cursor, colored sections) was explicitly rejected in favor of this.
- No page scrolling on a laptop screen: the 3D view stays put and only the control panel scrolls.
- No em dashes in any user-facing text.

Platform:
- One self-contained HTML file. It runs as a Claude artifact, from GitHub Pages, and opened straight from disk. The artifact sandbox allows scripts only from a few CDNs and fonts only from Google Fonts, and it may block requests to outside sites, which is why the libraries, the WASM geometry engine and the Switzer font are all embedded.
- Downloads inside Claude go through the artifact `downloads` capability, which people outside the owner's organization don't get; the page falls back to a normal browser download.

## 3. Screen layout

- **Top bar:** title, view tabs (Model, Plates, Parts, Checks) and camera buttons (Front, Angle, Side).
- **Stage (left):** the 3D model, with an overlay strip along the bottom for the **bench** (cards taken off the frame) and small set-aside cards you can drop anywhere on the stage. Below it, a loading animation (Play loading plus a scrubber).
- **Readout bar:** wall size, piece count, plate count, PLA estimate, a hardware line, and a fit-check summary that opens the Checks tab.
- **Panel (right, 340 px, scrolls):** collapsible sections, in order:
  1. **Saved:** name field, Save frame (settings, colors, art, bench), Save preset (settings only), list to load or delete, Make default, Use factory default, Export and Import as JSON. Stored in IndexedDB.
  2. **Cards:** preset (sleeve sizes, bare card), width, height, sleeved thickness, side play, lip cover.
  3. **Layout:** cards across and down, gaps, flat outer border (a mat-like band).
  4. **Loading mechanism:** four tiles. Slide-lock (front slides up 2 mm and lifts off), Snap-on (front clips on with hidden prongs), Drop-down (print-in-place hinge), Tilt-out (holder tips 5° forward and the card slides in from the top).
  5. **Pieces:** how to split the wall (one card per piece, fewest pieces, custom blocks), bowtie keys on/off, key fit (snug and tight sets, snug, tight, custom), snap catch (snap-on only), keyhole hangers.
  6. **Outer frame:** on/off, width, how far it stands proud, inner and outer edge (bevel or square), bevel size, engraved matching labels.
  7. **Look:** card art (upload, Pokémon card search via the TCGdex API, a slot grid mirroring the wall for drag and tap-to-swap), per-card holo coverage and pattern, body and frame filament colors with swatches, advanced per-part colors.
  8. **Bench:** cards replaced or removed from the frame, draggable back onto the grid or model.
  9. **Scene (preview only):** sleeves (glossy, matte, none), holo cards on/off with pattern (Auto or one of nine), lighting (six presets), wall or floating, wall or backdrop color.
  10. **Printer:** printer preset, bed size, bed margin, layer height, nozzle, fit clearance, front plate thickness.
- **Pinned at the bottom of the panel:** Download print files (primary) and Fit tests.

On phones (under 820 px) the stage pins to the top 62% of the screen and the panel scrolls beneath it.

## 4. Main workflows

1. **Design a wall:** pick card size, grid and mechanism. Watch fit checks. Optionally add a border and outer frame.
2. **Plan the art:** add images or search cards, drag them onto the model, swap them in the grid, send cards to the bench, park cards loose on the stage while deciding. Pick colors, sleeves, holo, lighting and backdrop to judge the look.
3. **Calibrate for a filament:** download Fit tests (bowtie key sizes 00 to 35, and five snap-on pairs at catch 0.15 to 0.55 mm), print, then enter the winning numbers in Key fit and Snap catch.
4. **Print:** Download print files gives a zip with one 3MF per plate, one STL per unique part in print orientation, and a README with the parts, steps and the filament color for each plate.
5. **Assemble:** bowtie keys join pieces on the back; outer frame strips press into the edge sockets and are matched by engraved codes (T1, B2, L1, R2…).
6. **Keep:** save frames and presets, set a default, export a backup.

## 5. How it is built

- `app/index.html` (about 1,350 lines) is the whole app source: HTML, CSS and one ES module. It imports three.js 0.160 and OrbitControls for the preview and manifold-3d 3.5.4 (WebAssembly) for solid geometry. Its libraries live in `app/lib/`.
- `build/build.py` bundles the module with esbuild, embeds the WASM as base64, and writes `index.html` (the full page) and `build/artifact.html` (the same page without the document shell, for publishing as a Claude artifact).
- Geometry: everything is built with manifold boolean operations from parameters in `derive(p)`; `panelize` splits the grid into bed-sized panels; `buildPanel` builds each backer and front; `hingeCell` and `tiltHolder` build the drop-down and tilt-out parts; `frameParts` builds the outer frame strips. Parts are deduplicated by a signature and packed onto plates.
- Export: a small store-only zip writer, a 3MF writer and a binary STL writer, all in the page.
- State:
  - `P`: all settings, saved to `localStorage` as `cardframe.v1`.
  - `ART`: card art per slot, in reading order, top-left first. Kept in `cardframe.art`.
  - `BENCH`: cards off the frame. Kept in `cardframe.bench`.
  - `PARK`: cards set aside loose on the stage. Kept in `cardframe.parked`.
  - Saved frames and presets: IndexedDB `cardframe`, store `saved`.
  - The default: `cardframe.mydefault`. Collapsed sections: `cardframe.collapsed`.
- Holo: a GLSL shader on a layer over the card art with nine patterns (mirror foil, sheen, starlight, cosmos, cracked ice, swirl, etched, rainbow, gold) and coverage (art window, full card, reverse). Auto picks from TCGdex rarity and set era.
- Debug hooks: `window.__cf` exposes the model and checks such as `interfere()`, `frameFit()`, `snapTest()`, `degen()`.

## 6. Testing and print validation

- `tests/*.js` are Playwright scripts run against `index.html` with mocked TCGdex responses: UI layout (`ui2`), downloads and fit tests (`fit`), card search (`search`), drag and drop (`dnd`, `bench`), scene and lighting (`scene`, `light`), saving (`saved`), holo (`holo`, `holo2`), snap geometry (`snap`), labels (`labels`).
- `tools/layers_strict.py` slices exported parts layer by layer and reports floating islands, cantilevers and bridges. Watertightness is checked with trimesh.
- `prints/` holds the fit test plates and the original single-module test prints.

## 7. Known rough edges (good starting points)

- **Two overlapping concepts for cards not on the frame:** the bench (strip and panel section) and loose set-aside cards anywhere on the stage. They could be unified or made clearly distinct.
- **Spare slots:** the slot grid can still show faded spare cards beyond the wall size (left over when the grid shrinks), alongside the bench.
- **Camera framing:** the preview bench strip can cover the bottom of the model; framing doesn't account for it.
- **Long panel:** ten sections and about 40 controls. Collapsing helps, but there is no search, no "basic vs advanced" split, and some settings only matter for one mechanism.
- **No undo or redo** for settings, art moves or deletions (bench delete and Clear bench are permanent).
- **Heavy rebuilds:** every geometry change rebuilds the model in the main thread (a "Building…" badge shows). Large grids with engraved labels make many unique parts and slow down.
- **Discoverability:** dragging cards off the model, tap-to-swap, the bench, the matching labels and the holo per-card controls are not obvious without being told.
- **Search:** results are a fanned stack with hover lift; there is no filter by set or rarity, no detail view, and the shared Claude link may block the TCGdex request (a message explains this).
- **Plates view:** a static diagram; you can't click a plate to see its parts in 3D or download one plate.
- **Fit checks:** a flat list in a tab; they don't point at the part or setting they're about.
- **Phone layout:** works but has had far less attention than desktop.
- **Accessibility:** keyboard use of drag and drop, focus order in the panel, and screen reader labels for the 3D view are thin.
- **Saved items:** no thumbnails, no rename, no duplicate.

## 8. The ask

Go through the app (open `index.html`, or read `app/index.html`) and propose UI and quality-of-life changes. Please:

1. Use the app as the owner would: design a wall, plan art, calibrate, export, save. Note where it is slow, confusing or fiddly.
2. Propose changes, each with:
   - the problem, in one or two sentences, with where it shows up;
   - the change you suggest, concrete enough to build (a short sketch or wording is welcome);
   - impact (high, medium or low) and effort (small, medium or large);
   - anything it would touch in the constraints above.
3. Group them as: layout and navigation, card planning (art, bench, search, holo), design controls, export and printing, saving, feedback and errors, mobile, accessibility.
4. End with your top five, in the order you would build them.

Keep proposals inside the constraints in section 2. If you think a constraint itself should change, say so separately and explain why. Proposals only; don't change the code.
