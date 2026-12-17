# Card frame builder

A browser app for designing modular, 3D printed wall frames for sleeved trading cards, with no glass or acrylic. Set the card size, grid and spacing, pick a loading mechanism, preview it in 3D with your own card art and filament colors, and download print-ready 3MF and STL files that are already split to fit your printer bed.

Built around a Bambu Lab P1S (256 × 256 mm bed) and PLA. Every part prints with no supports.

## Open it

- **Single file:** `index.html` at the top of the repo is the whole app in one file. Double-click it, or turn on GitHub Pages for this repo (Settings > Pages > Deploy from branch > `main` / root).
- **Source:** `app/index.html` loads its libraries from `app/lib/`. Serve the `app` folder with any static server, for example `python3 -m http.server` inside `app/`.

## What it does

**Frames**
- Card or sleeve presets (66 × 91 standard sleeve, small sleeve, bare card, perfect fit) or custom sizes.
- Any grid from 1 × 1 up, with spacing, lip cover and side play.
- Four loading mechanisms that keep the card flat at all times:
  - **Slide-lock:** the front slides up 2 mm and lifts off.
  - **Snap-on (default):** the front clicks on with four hidden bridge-beam latches, chosen from printed tests (see `SNAP_A5_HANDOFF.md`).
  - **Drop-down:** prints in place with a built-in hinge.
  - **Tilt-out:** the holder tips forward 5° and the card slides in from the top.
- Hidden grip pockets under the lips, so the front stays clean.
- Splits the wall into pieces that fit the bed, joined with bowtie keys on the back. Keyhole hangers for #6 screws.
- Optional flat border (a mat-like band) and an outer frame that locks into the edge key slots, with width, height and bevel settings.
- Key fit presets (snug 0.15, tight 0.20, custom) and a Snap catch setting for snap-on fronts, with a **Fit tests** print (bowtie key sizes and three snap-on latch pairs) for checking new filament.
- Engraved matching codes on the back of each outer frame strip and its socket on the grid (T1, B2, L1, R2…), so scrambled pieces go back in the right place.
- Fit checks that flag problems before you download.
- An **install helper** to print: a strip with a pencil hole wherever a screw goes, its top edge at the top of the finished wall and a notch at the middle. Hold it up, level it, and mark through the holes. Comes flat or with a ledge for a spirit level, and only spans the screws, splitting into keyed pieces if it is longer than the bed.

**Working in the app**
- The settings panel has four tabs: **Frame** (card size, layout, mechanism, pieces, outer frame), **Cards** (art, search, the wall grid), **Look** (filament colors, sleeves, holo, lighting, backdrop) and **Print** (printer, fit, fit tests and the install helper). Keys 1 to 4 switch tabs.
- On a phone, the panel tabs sit at the bottom, the readout folds into one line, and Download lives in the Print tab.
- Undo and redo for every change (Ctrl or Cmd+Z, Shift+Z or Y), with Undo also offered in the status line after anything destructive.
- The open wall is a named frame. The name in the top bar shows Saved or Edited; Ctrl or Cmd+S saves over it, and the menu behind the name holds Save as new, presets, defaults, Reset, Export and Import.

**Binder**
- A catalogue of your favorite, owned and wanted cards: search Pokémon cards and mark them with one click, or add your own scans. Grid or nine-pocket binder pages, filters, tags, notes, condition, copies and price paid. Mark a wanted card Got it when you find it. Put any card on the wall from its details, or pick binder cards in the builder's Cards tab. Export to JSON or a spreadsheet; import merges.

**Collection**
- A Collection view shows every saved frame in 3D at true scale on one wall. Drag frames around; they snap to each other's edges and to an even gap. Set the wall's size and color, and see the total footprint, PLA and cost.

**Preview**
- Live 3D model with a loading animation, front, angle and side views.
- Card art: upload images, drop them on a card on the model, or search Pokémon cards (via the free TCGdex API). In the Cards tab, click a card to select it (on the model or in the grid); new art goes to the selected card, then selection moves to the next empty one. Drag to rearrange. Cards keep their row and column when the grid changes.
- Replaced or removed cards go to the bench, a row under the 3D view. Cards dropped anywhere else on the stage stay there as small set-aside cards for planning.
- Holo cards (off by default): nine foil patterns based on real cards, picked automatically from rarity and era or set per card.
- Filament colors for body and frame, with per-part overrides.
- Glossy, matte or no sleeves. Six lighting presets (studio, gallery spotlight, daylight window, warm lamp, picture light, flat). Hang on a wall (with shadows) or float, with any wall or backdrop color.

**Saving**
- Save whole frames (settings, colors and art) or presets (settings only) in your browser. Card images are stored once each in IndexedDB, so walls of any size survive a reload.
- Make any settings your default; Reset goes back to them.
- Export and import everything, images included, as a `.json` file.

**Download**
- The readout shows wall size, pieces, plates and grams of PLA with an estimated cost at $17.50 per kg.
- Fit checks that fail point at the setting: a red dot on the control, the reason under it, and a button that applies the fix.
- A zip with one 3MF per build plate (named by what is on it), a wall map seen from the back at true size, one STL per unique part in print orientation, and a README listing the parts, steps and which filament color goes on each plate.

## Repo layout

| Path | What it is |
| --- | --- |
| `app/index.html` | App source (HTML, CSS and JS in one file) |
| `app/lib/` | three.js 0.160, OrbitControls, manifold-3d 3.5.4 (JS + WASM) |
| `build/build.py` | Bundles the app, libraries and WASM into one file |
| `index.html` | The built single-file app |
| `tests/` | Playwright checks for the UI, downloads, card search, drag and drop, scene and saving. `review.js` covers the review changes; `parity.js` with `tools/parity.py` proves print files match another build |
| `tools/` | Python printability checks: layer-by-layer scan for floating islands, cantilevers and bridges |
| `prints/` | Bowtie key fit test, fit tests (keys and snap-on) and the original test modules |
| `FABLE_BRIEF.md`, `FABLE_REVIEW.md` | The design and usability review brief, and the review itself |
| `HANDOFF.md` | Current state and next steps, for picking the project up in a new chat |
| `concepts/` | Early mechanism concept sheets |

## Build and test

```
npm install
npm run build      # writes index.html and build/artifact.html
npm test           # runs the Playwright checks against index.html
```

The printability tools need Python with `trimesh`, `shapely`, `rtree` and `manifold3d`:

```
python3 tools/layers_strict.py path/to/print_files.zip
```

## Credits

- [three.js](https://threejs.org) (MIT) for the 3D preview.
- [Manifold](https://github.com/elalish/manifold) (Apache 2.0) for the solid geometry.
- [Switzer](https://www.fontshare.com/fonts/switzer) by Indian Type Foundry, via Fontshare, embedded in the page.
- Card search uses the [TCGdex](https://tcgdex.dev) API. Card images belong to their owners and are not stored in this repo.
