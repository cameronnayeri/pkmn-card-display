# Card frame builder: UI and quality-of-life review

Dec 14, 2026 · Review by Fable, in answer to `FABLE_BRIEF.md`

The builder works well on a small wall. Most of the friction comes from four places: a control panel three screens long, card planning where selecting and swapping are the same click, destructive actions with no undo, and engraved labels that make a framed wall rebuild 4 to 30 times slower. The proposals below are grouped as the brief asks and end with the five to build first. All of them stay inside the constraints in section 2 of the brief.

## What was tested

The review read `app/index.html` at commit `241b848` (one later commit, `1a7fa66`, only changes engraving depth and does not affect the findings) and ran the built `index.html` in headless Chromium at 1440 × 900, 1280 × 720, 1024 × 640 and a 390 × 664 touch viewport. Each workflow in the brief was walked: design a wall, plan art, calibrate, export, save. Items marked "measured" come from those runs; the rest come from reading the code.

Three limits apply:

- The card database is not reachable from the review environment, so search ran against stand-in responses like the ones in `tests/search.js`. Search findings cover layout and behavior, not real result quality.
- Timings come from a cloud machine with software rendering. Ratios between cases are reliable; the milliseconds will differ on a desktop with a GPU.
- Nothing was printed. The proposals change the UI and how the export is packaged, not the part geometry.

Each proposal has an id (L1, C2 and so on), an impact and effort rating, the problem, the change, and a constraints line only where a constraint from section 2 of the brief is touched.

## Problems found while testing

These are defects, not design proposals. The first one loses files.

| Problem | Where it shows up | Suggested fix |
| --- | --- | --- |
| Two different outer frame strips are written to the zip under one file name, so unzipping keeps only one of each. Measured on a 4 × 3 wall with the outer frame and labels on: 32 STL entries in the zip, 30 files after unzipping. | `parts/frame_top_strip_174_mm_x1.stl` and `parts/frame_bottom_strip_174_mm_x1.stl` each appear twice with different geometry, because the engraved codes differ. The Parts table shows the same duplicate names. The per-plate 3MF files are complete. | Put the tongue codes in the part name, for example "Frame top strip T1 T2, 174 mm". |
| Plate titles name only the first part on the plate. | "Plate 1 · 5 × backer 1×1 a" holds backers A to E. The same text becomes the 3MF file name and the README filament list. | Title by kind and contents: "Plate 1 · 5 backers (A to E)". See E2. |
| A part too large for the bed can crash the plate view. Measured: 1 of 400 random setting combinations (tilt-out with a 160 mm tall card). | `pack` leaves an empty plate, `renderPlates` reads its first item, and the stage shows "Could not build this combination" in place of the real cause. | Skip empty plates and let the "A piece is larger than the usable bed" check report it. |

## Layout and navigation

### L1. Split the panel into four tabs: Frame, Cards, Look, Print

*Impact high · Effort medium*

**Problem.** The panel holds 2,330 px of controls in an 814 px column at 1440 × 900 (634 px at 1280 × 720), so it is about three screens long. Its ten sections mix frame geometry, card planning, preview-only settings and printer settings in one fixed order.

**Change.** Pin a four-way segmented control at the top of the panel, in the same style as the Sleeves control:

- **Frame:** Cards (size), Layout, Loading mechanism, Pieces, Outer frame.
- **Cards:** card art, search, the wall grid, the selected card.
- **Look:** filament colors, sleeves, holo, lighting, wall or backdrop.
- **Print:** printer, fit (clearance, key fit, snap catch), fit tests, download.

Saved moves to the top bar (S1). The last open tab is remembered, and keys 1 to 4 switch tabs. By the measured section heights, Look and Print each fit on one screen and Frame is about 990 px before L2.

**Constraints.** Fits the minimal direction: one existing control style, no new color. Only the panel scrolls, and it scrolls far less.

### L2. Fold rarely changed settings under "More" and mark what differs from default

*Impact medium · Effort small*

**Problem.** Every setting has the same weight. Side play, lip cover, bed margin, layer height, nozzle and front plate thickness sit beside the few settings that change on most walls.

**Change.** Reuse the "Advanced colors" disclosure. Cards keeps preset, width, height and thickness. Printer keeps the printer preset and fit clearance. Outer frame keeps on or off, width and proud. Everything else goes under "More" in its section. Put a small dot beside any label whose value differs from the default; clicking the dot resets that one setting.

### L3. Give the bench its own row so it stops covering the model

*Impact high · Effort small*

**Problem.** The bench strip is an overlay on the bottom of the 3D view, and the camera framing ignores it. Measured in Front view at 1440 × 900: the strip is 75 px tall and the bottom edge of a 3 × 2 wall sits under it. On a phone, one benched card covers the lower half of a 171 px view.

**Change.** Make the bench a row of the stage grid, between the view and the loading row, shown when it holds cards or a drag is in progress. The canvas already resizes through its `ResizeObserver` and the vertical field of view is fixed, so the wall stays fully framed with no change to `frameCam`.

**Constraints.** The 3D view stays in place but gets shorter when the row appears.

### L4. Make orbit and card dragging distinct

*Impact high · Effort small to medium*

**Problem.** A drag that starts on a card with art always moves the card, and orbit is switched off for that drag. On a full wall the cards are about 78% of the wall face, so orbiting only works from the gaps or the background. A click on a model card does nothing, and the cursor never changes, so neither behavior is signalled. Measured: a drag from card 2 raised the "card 2" ghost and set the card aside; a click selected nothing.

**Change.** Tie card dragging to the Cards tab (L1). In Cards, hovering a card on the model shows a 1 px outline and a grab cursor, a click selects it (C1) and a drag moves it; dragging the background still orbits. In the other three tabs every drag orbits.

### L5. Use the readout bar for numbers that drive decisions

*Impact medium · Effort small*

**Problem.** The right half of the readout bar repeats the hardware line from the Parts tab (card pitch, depth, keyholes, keys), and at 1024 px wide it is clipped (measured). The numbers needed when planning a wall and buying filament are missing: wall size in inches, and grams per color.

**Change.** Keep Wall size, Pieces, Plates, PLA and the check summary. Clicking Wall size switches between mm and inches. Split PLA by filament when body and frame differ, for example "Light Gray 140 g · Jade White 62 g". Keep the hardware line in Parts only.

### L6. Small top bar fixes

*Impact low · Effort small*

**Problem.** A camera button stays pressed after a manual orbit (measured: Angle still pressed). There is no quick way back to a framed view except clicking a camera button, and there are no keyboard shortcuts.

**Change.** Clear the pressed state when an orbit starts. Double-click the background to reframe. Add shortcuts and list them in one "?" sheet: 1 to 4 for panel tabs, F, A and S for cameras, Space to play loading, / to focus card search, Ctrl or Cmd+Z to undo (F1), Ctrl or Cmd+S to save (S1).

### Sketch of the proposed layout

```
+------------------------------------------------------------------------------+
| Card frame builder   [Living room · Edited]*   [Undo · Redo]*                |
|                         Model  Plates  Parts  Checks      Front  Angle  Side |
+-------------------------------------------------+----------------------------+
| 3D view                   [Dimensions · Image]* | [Frame|Cards|Look|Print]*  |
|                                                 |                            |
|            [ ]  [#]  [ ]                        | Frame: card size,          |
|            [ ]  [ ]  [ ]                        |   layout, mechanism,       |
|                                                 |   pieces, outer frame      |
|  Click selects a card, drag moves it            | Cards: art, search,        |
|  (Cards tab only)                               |   wall grid, selected      |
+-------------------------------------------------+   card                     |
| Bench: its own row, the one place for cards     | Look: filament colors,     |
| off the wall *                                  |   sleeves, holo,           |
+-------------------------------------------------+   lighting, backdrop       |
| Status line: Loaded Living room. Undo *         | Print: printer, fit        |
+-------------------------------------------------+   and calibration,         |
| Play loading                                    |   fit tests, download      |
+-------------------------------------------------+                            |
| Wall size (mm or in) · Pieces · Plates ·        |                            |
| PLA by color · Checks                           |                            |
+-------------------------------------------------+----------------------------+
* new or moved
```

The sketch combines L1, L3, L4, S1, F1, F4, D4 and E6. The panel shows one tab at a time; the four boxes list what each tab holds.

## Card planning

### C1. Separate selecting a card from swapping it

*Impact high · Effort small*

**Problem.** In the wall grid, clicking a card selects it and clicking a second card swaps the two. Selecting is also the only way to reach a card's holo settings and "To bench". So editing two cards in a row swaps them (measured) unless the first is clicked again to deselect.

**Change.** A click only selects, in the grid or on the model. The selected card gets one inspector row under the grid: name and rarity, holo coverage and pattern, "To bench", "Replace". Rearranging is by drag, which already works in both places. On touch, a "Swap" button in the inspector arms the next tap. Change the note to "Click a card to edit it. Drag to rearrange."

### C2. Send new art to the selected card

*Impact high · Effort small*

**Problem.** A clicked search result fills the first empty slot even when a card is selected. Measured: with card 4 selected, the result landed on card 2. A file dropped on a specific card on the model also goes to the first empty slot. Filling one position takes a click and then a drag.

**Change.** With a card selected, a clicked result or added image goes there, and the card it replaces goes to the bench. Selection then advances to the next empty slot, so a wall fills in reading order with one click per card. A file dropped on a model card lands on that card. The status line names the position: "Charizard added to row 2, column 1."

### C3. Keep card positions when the grid changes, and retire spare slots

*Impact high · Effort small to medium*

**Problem.** Art is stored as one list in reading order, so changing Across reflows every card. Measured: going from 3 × 2 to 2 × 2 moved the top-right card to the bottom-left. Cards past the new size stay behind as faded "spare" slots, a third kind of off-wall card beside the bench and set-aside cards.

**Change.** Remap by row and column when the grid changes, so a card stays in its row and column. Cards that fall outside the wall go to the bench with a status line: "2 cards moved to the bench." Undo (F1) brings them back.

### C4. One place for cards that are off the wall

*Impact medium · Effort medium*

**Problem.** A card off the wall can be in the bench strip, in the Bench panel section (the same cards, shown twice), loose on the stage, or in a spare slot. Loose cards sit at a fixed fraction of the view, so they land over the model when the window or camera changes.

**Change.** Keep the bench strip (L3) as the only place and remove the Bench panel section. A drop on the empty stage goes to the bench. To keep what set-aside cards were for, seeing a candidate next to the wall, preview a dragged card in the slot under the pointer before release. Move existing set-aside cards to the bench on first load.

### C5. Search results that can be read

*Impact high · Effort medium*

**Problem.** Results are a fanned stack that shows the top 34 px of each card until hovered. One Pokémon can have dozens of printings and the visible strip is mostly the name, so finding the right printing means hovering cards one by one. No set, number or rarity is on screen, and there is no filter.

**Change.** Show results as a three-column grid of whole thumbnails with a one-line caption taken from the id that is already returned, for example "sv3 · 100". Group by set, newest first, using one cached request for the set list. Add set chips above the results to filter what has loaded. Hover or long-press opens a large preview. Let the results use the full height of the Cards tab while a search is open.

**Constraints.** The card database was not reachable from the review environment. The set list request and any server-side filter need checking against the TCGdex documentation, inside Claude and on GitHub Pages. Keep the current "could not reach" message as the fallback.

### C6. Paste images, and show progress on multi-file adds

*Impact medium · Effort small*

**Problem.** Own images come in through a file picker or a drop on the model. There is no paste, and nothing shows while several files are resized (measured: five small files took 1.3 s with no feedback).

**Change.** Accept a pasted image (Ctrl or Cmd+V) into the selected card or the first empty one. Show "Adding 3 of 12" in the status line during multi-file adds.

### C7. Put the holo controls together

*Impact medium · Effort small*

**Problem.** The "Holo cards" switch and default pattern are in Scene. The per-card coverage and pattern are in Look and appear only while a card is selected. The per-card pattern menu is clipped to "Default (…" at 1440 × 900.

**Change.** One Holo row in the Look tab: on or off, and the default pattern. Per-card overrides live in the card inspector (C1), with "Apply to all holo cards". Rename the per-card default to "Auto" so it fits.

### C8. Keep the wall grid usable on large walls

*Impact low to medium · Effort small*

**Problem.** The panel grid shrinks to fit the wall. At 12 × 12 each slot is 16 × 22 px (measured), too small to drag or recognize.

**Change.** Hold a minimum slot width of about 28 px and let the grid scroll inside a fixed-height box. With L4, the model in Front view is the main surface for arranging a large wall.

## Design controls

### D1. Build the preview without engraved labels

*Impact high · Effort small to medium*

**Problem.** With the outer frame and matching labels on, every edge piece carries its own engraved code and becomes a unique part. Rebuild time then grows with the wall, and every slider pause stalls the page. The labels are on the back and never show in the preview. With the frame off, slide-lock walls from 3 × 2 to 12 × 12 all rebuilt in 15 to 22 ms.

| Wall, slide-lock with outer frame | Rebuild, labels off (ms) | Rebuild, labels on (ms) | Unique parts, off / on |
| --- | --- | --- | --- |
| 3 × 2 | 39 | 172 | 7 / 20 |
| 3 × 3 | 20 | 233 | 8 / 28 |
| 6 × 4 | 23 | 374 | 8 / 44 |
| 9 × 6 | 24 | 578 | 10 / 68 |
| 12 × 12 | 32 | 968 | 10 / 112 |

Measured as the median of three rebuilds per case. Piece and plate counts were identical with labels on and off.

**Change.** Build the preview with labels off. Build the labelled parts when the Plates or Parts tab opens or on download, behind the existing "Preparing…" state, and cache them until a geometry setting changes. This probably removes the need to move geometry into a worker; revisit that only if large walls still stall. Separately, color, lighting and backdrop changes rebuild the whole three.js scene (measured: 48 ms at 6 × 4, 156 ms at 12 × 12 with software rendering); set material colors and the background in place instead.

**Constraints.** The exported files must stay identical to today's. The existing `labels` and `fit` tests can guard that.

### D2. Number boxes that commit once and step with arrow keys

*Impact medium · Effort small*

**Problem.** A number box applies every keystroke. Measured: typing 2 on the way to 20 in Gap across sets the gap to its minimum of 3 and, after the 220 ms pause, rebuilds with red checks before the 0 arrives. Arrow keys do nothing in the box.

**Change.** Commit on Enter, Tab or blur; Escape restores the old value. Up and Down step by the slider's step, with Shift for ten steps. Show the unit in the box ("13 mm").

### D3. Size the wall from its outside dimensions

*Impact medium · Effort small to medium*

**Problem.** A wall is usually planned from the space it has to fill, but the only inputs are card counts and gaps. Hitting a target width means nudging Gap across while reading the Wall size readout.

**Change.** Make the Wall size readout editable. Typing a width solves Gap across and typing a height solves Gap down, clamped to the slider range, with a note when the target cannot be met. Add a link toggle between Gap across and Gap down so one slider moves both.

### D4. Dimension lines in Front view

*Impact medium · Effort medium*

**Problem.** The preview shows proportion but no sizes. Overall size is in the readout bar; card pitch, gap, border and frame width are only in the panel.

**Change.** A Dimensions toggle beside the camera buttons draws thin dimension lines over the Front view: overall width and height, one card pitch, one gap, the border and the frame width. Draw them as an SVG overlay placed with the same projection `__cardXY` uses. Off by default.

**Constraints.** Thin gray lines and Switzer numerals keep it inside the UI direction.

### D5. Show what each mechanism costs

*Impact low to medium · Effort small*

**Problem.** The four mechanism tiles differ in ways that only appear after choosing one and reading the checks: the minimum gap, the parts per card, and what shows on the front.

**Change.** Under the tiles, replace the one-line description with those three facts for the selected mechanism, for example "Needs 12.8 mm across · 2 parts per card · thin shadow line above each front". If the current gaps are too small for a tile, mark it with the amber dot and offer the fix when it is clicked (F2).

## Export and printing

### E1. Name parts by where they go, and add a wall map

*Impact high · Effort medium*

**Problem.** With the frame and labels on, backers and fronts are named by letter. The 4 × 3 test wall has 22 lettered parts, "Backer 1×1 A" to "Front 1×1 K". The engraved codes identify a printed piece, but the file names, the Parts table and the README do not say which position a lettered part is.

**Change.** Name edge pieces by position and code, for example "Backer, top left (T1 L1)" and "Backer, top edge (T2)". Add a wall map: the grid seen from the back with each piece name, the frame strip codes, key positions and keyholes. Show it in the Parts tab and write it into the zip as `wall_map.svg`.

**Constraints.** Names and a drawing only; no geometry changes, so the no-supports rule is untouched.

### E2. Make the Plates view something to work from

*Impact medium to high · Effort medium*

**Problem.** Plates are static outlines. Parts on a plate are unlabelled, one plate cannot be downloaded by itself, and nothing tracks which plates are printed. The 4 × 3 test wall with a frame is 8 plates; a 12 × 12 wall with a frame is 54 (measured).

**Change.** Give each plate a title that lists its contents, its grams and filament name, a "Download plate" button, and a "Printed" checkbox stored with the saved frame. Hovering a part shows its name. Clicking a plate tints its pieces on the model.

### E3. A calibration step that takes the fit test numbers

*Impact high · Effort medium*

**Problem.** Fit tests download from the bottom of the panel, but the results are entered elsewhere: Pieces, Key fit, Custom, Key size for keys, and Snap catch, which is only visible while Snap-on is selected. The values are global, so switching filament means retyping them. Custom key fit also prints one key set, although the test produces both a snug pick and a tight pick.

**Change.** In the Print tab, add a Fit section with the Fit tests button and chip rows that match the engraved numbers: keys 00 to 35 (pick snug, pick tight) and snap pairs 15 to 55. Store the picks with the fit clearance as a named filament profile, for example "PLA Basic, Jade White", and let a saved frame point at a profile. "Snug + tight sets" then uses the calibrated pair instead of the fixed 0.15 and 0.20.

### E4. One Bambu Studio project instead of one 3MF per plate

*Impact high · Effort large*

**Problem.** Each plate is a separate plain 3MF with no filament assigned. An 8-plate wall means eight imports, and setting each color by hand from the README.

**Change.** Also write one project 3MF that holds every plate, the object names, and body and frame assigned to two filaments. Keep the per-plate files as the portable fallback.

**Constraints.** Bambu's multi-plate project layout is its own extension of 3MF and was not tested in this review. It needs a short spike against Bambu Studio before committing. It adds code to the single file but no outside dependency.

### E5. A more complete zip

*Impact medium · Effort small*

**Problem.** The zip is named by grid and mechanism only (`card_frame_4x3_slide.zip`). The settings are a JSON line at the end of the README that nothing can read back. The README prints the wall size as "349 × 348mm".

**Change.** Name the zip after the saved frame. Add `frame.json` in the Import format so a print folder can restore the design, a card list by position (name, set, number), and a PNG of the Front view. Fix the missing space.

### E6. Save an image of the preview

*Impact medium · Effort small*

**Problem.** The preview is good enough to judge color and arrangement, but the only way to keep or share it is a screenshot with the UI in it.

**Change.** Add "Save image" beside the camera buttons: a PNG of the current view at twice the screen resolution, without overlays.

**Constraints.** Inside Claude it goes through the same `downloads` capability and browser fallback as the zip.

## Saving

### S1. Treat the open wall as a named frame

*Impact high · Effort medium*

**Problem.** Saving always creates a new entry. Measured: saving twice under one name gives two identical "Living room" entries. Nothing shows which saved frame is open or whether it has changed since.

**Change.** Show the frame name in the top bar with "Saved" or "Edited" beside it. Save (Ctrl or Cmd+S) updates the open frame; "Save as new" makes a copy. Clicking the name opens the list of frames and presets, plus the default actions that are now split between the top and the bottom of the panel: Make default, Use factory default, Reset to defaults.

### S2. Do not replace a wall without warning

*Impact high · Effort small*

**Problem.** Loading a saved frame replaces the wall, the bench and the set-aside cards at once. Measured: 5 cards on the wall, load, 3 cards; the 2 unsaved ones are gone, not benched. Deleting a saved item, Reset to defaults and Clear bench are also instant and final.

**Change.** With undo (F1), each of these shows a status line such as "Loaded Living room. Undo" and needs no dialog. Until undo exists, ask once inline when the open wall has unsaved changes: "Replace the current wall? Save first · Replace · Cancel."

### S3. Move working card art out of localStorage

*Impact high · Effort medium*

**Problem.** The wall, bench and set-aside cards are kept as data URLs in localStorage, which holds about 5 million characters in Chromium. Measured with stand-in card images of about 120 KB each: the store filled at 32 cards and card 33 was missing after a reload. The warning is appended to the note under the wall grid, which was off screen at the time. Bench and set-aside saves fail with no message. Saved frames are not affected, because they already use IndexedDB.

**Change.** Store each image once in IndexedDB, keyed by a content hash, and keep only ids in the working state and in saved frames. That also stops every saved frame from carrying its own copy of each image. If a write fails, say so in the status line.

**Constraints.** Still one file and still on the device. Real card scans may be smaller or larger than the stand-ins, which moves the 32-card limit but does not remove it.

### S4. Thumbnails, rename, duplicate

*Impact medium · Effort small to medium*

**Problem.** Saved items show a name, a type, a date and an art count. Telling two walls apart means loading them, which replaces the current one (S2).

**Change.** Capture a small Front view image at save time and show it in the list, with a subtitle such as "3 × 2 · Slide-lock · 6 cards · Dec 14". Rename in place, and add Duplicate. Allow exporting a single frame, and accept a `.json` dropped on the page as an import.

## Feedback and errors

### F1. Undo and redo

*Impact high · Effort medium*

**Problem.** Nothing can be undone: slider changes, card moves, Clear frame, Clear bench, deleting a bench card, loading a saved frame, Reset to defaults.

**Change.** Keep one history of snapshots holding the settings and the card lists. Images are held by reference, so a snapshot is small. Record on commit (slider release, drop, click), keep 50 steps, and bind Ctrl or Cmd+Z and Shift+Z, with two buttons in the top bar. Destructive actions show "Undo" in the status line (F4).

### F2. Checks that point at the setting and offer the fix

*Impact high · Effort medium*

**Problem.** Checks are a flat list in their own tab. A red check often names the exact value needed ("Increase the space between cards across to at least 12.8 mm"), but the setting has to be found by hand, sometimes in a collapsed section.

**Change.** Give each check the id of the setting it concerns and, where one exists, the value that clears it. In the Checks tab and in the readout bar, a failing check gets a button: "Set gap across to 12.8 mm". Clicking a check that has no automatic fix opens the right tab and focuses the control. The control itself gets a red dot and the message under it.

### F3. Make a failed build look failed

*Impact medium · Effort small*

**Problem.** When a wall cannot be built (measured with a card cell larger than the bed), the previous model stays on the stage and looks valid. The only cue on the stage is "Adjust the parameters" in 12 px faint text, and the hardware line still describes the old model.

**Change.** Dim the stale model and show the error text in the middle of the stage with its fix button (F2). Clear the hardware line.

### F4. One status line

*Impact medium · Effort small*

**Problem.** Messages appear in four places: under the download buttons, in place of the help note in Saved, under the search box, and under the wall grid. Some are off screen when they appear (S3).

**Change.** One status line at the bottom of the stage, marked `aria-live`, with an optional action such as Undo. "Building…" moves there too.

### F5. Teach the hidden moves in place

*Impact medium · Effort small*

**Problem.** Dragging cards off the model, the bench, per-card holo and the matching labels are not signalled anywhere a new user looks.

**Change.** Empty slots show a "+" that opens search aimed at that slot (C2). The first time art is on the wall, the status line says once: "Drag a card to move it. Drag it off the wall to bench it." The hover cues in L4 and the shortcut sheet in L6 cover the rest.

## Mobile

### M1. Give the model and the controls more room

*Impact high on phones · Effort medium*

**Problem.** Measured at 390 × 664: the top bar wraps to two rows (106 px), the loading row takes 47 px and the readouts 86 px, which leaves a 3D view 171 px tall. Below it, 166 px of controls show between the pinned stage and the pinned download box, about four rows.

**Change.** Make the top bar one row: the four view tabs become one menu, and the camera buttons move onto a corner of the canvas. Fold the loading demo into a play button on the canvas. Collapse the readouts to one line ("228 × 202 mm · 26 pieces · 3 plates · 160 g") that expands on tap. Move Download into the Print tab (L1) so the pinned box goes away, and put the four panel tabs in a bar at the bottom. With the stage at 45% of the height, that gives about 220 px of model and 320 px of controls.

**Constraints.** Phone layout only. The desktop rule that the 3D view stays put still holds, because the stage stays pinned.

### M2. Touch targets and touch-only gaps

*Impact high on phones · Effort small*

**Problem.** Delete buttons on bench and set-aside cards appear only on hover and are 16 px wide. In touch emulation they never showed (measured), which left Clear bench as the only way to delete a bench card; on a real phone it depends on how the browser maps a tap to hover. Targets are small: section headers are 21 px tall, view tabs 28 px, swatches 26 px. Full labels and several hints exist only as hover tooltips, for example "Thickness" for "Sleeved card thickness" and its single or double sleeve guidance.

**Change.** Under `@media (pointer: coarse)`, raise targets to 40 px. Tapping a bench card selects it and shows "To wall" and "Delete" in the inspector row (C1). Tapping a label shows its hint under the control.

### M3. Keep focused controls clear of the pinned areas

*Impact medium · Effort small*

**Problem.** The stage and the download box are pinned, so a control brought into view can end up underneath them. Seen in testing: a wall grid slot scrolled into view landed behind the stage.

**Change.** Set `scroll-margin-top` to the stage height and `scroll-margin-bottom` to the download box height on panel controls.

## Accessibility

### A1. Stop rebuilding the whole panel on every change

*Impact high · Effort small for a stopgap, medium done properly*

**Problem.** Most actions replace the panel's HTML. Measured: after toggling a checkbox, changing a menu, picking a mechanism or picking a swatch from the keyboard, focus is on the page body. The default panel has 187 focusable controls, so a keyboard user starts again from the top each time.

**Change.** Stopgap: remember the focused control's id before a render and focus it again after. Proper fix: update only the section that changed. Do that as part of L1, which reworks the panel rendering anyway.

### A2. Move cards from the keyboard

*Impact medium · Effort medium*

**Problem.** Rearranging needs a pointer. Bench and set-aside cards cannot take focus, and their delete buttons stay hidden until hover.

**Change.** Arrow keys move focus through the wall grid. Enter picks up a card, arrows choose the target, Enter drops and Escape cancels. B sends the selected card to the bench, and Delete removes a focused bench card. Each move is announced on the status line (F4): "Charizard moved to row 1, column 3."

### A3. Names, roles and live regions

*Impact medium · Effort small*

**Problem.** Several controls have no accessible name or the wrong role, and state changes are not announced.

**Change.**

- View tabs are pressed-state buttons. Use `tablist`, `tab` and `aria-selected`.
- The canvas has no name. Give it `role="img"` and a label refreshed on each build: "3 by 2 wall, slide-lock, 5 cards placed."
- Swatches and wall grid slots are named only by `title`. Add `aria-label`.
- The "×" buttons need labels such as "Delete Living room".
- "Building…" and the check summary are not announced. Route them through the status line (F4).
- Each slider is two tab stops, the slider and its number box. Take the slider out of the tab order once the number box steps with arrow keys (D2).

### A4. Contrast and color-only cues

*Impact low to medium · Effort small*

**Problem.** The faintest gray, `--faint` (#5c5c5a), is 2.9:1 against the background. It carries the stage hint, input placeholders, the empty bench text and disabled buttons. Check status is a 6 px dot, and a pass and a warning differ by color alone.

**Change.** Use about #7d7d7a (4.6:1) wherever `--faint` is text, and keep the current value for borders. Start each check with a word ("Warning", "Problem") or give the dots distinct shapes.

**Constraints.** Stays quiet and gray; the one light accent is unchanged.

## Constraints

No constraint in section 2 of the brief needs to change. Three proposals sit close to one and are worth a decision before building:

- **Only the panel scrolls, the 3D view stays put.** L3 makes the 3D view shorter while the bench holds cards. The view does not move or scroll.
- **Hyper-minimal UI.** L4 and D4 put marks on the stage: a 1 px hover outline, and dimension lines that are off by default. F2 adds a red dot beside a failing control, using the red the checks already use.
- **One self-contained file.** S3, E1 and E4 add code but no outside dependency. If geometry ever moves to a worker after D1, it can be created from an inline blob; whether the Claude artifact sandbox allows that was not tested.

## Top five, in build order

1. **D1, preview without engraved labels.** The smallest change with the largest felt effect: a framed wall rebuilds 4 to 30 times faster. Fix the duplicate STL file names in the same pass, since both live in the label and export code.
2. **F1, undo and redo, with S2.** Every destructive action becomes safe, and later proposals can show "Undo" instead of adding confirmation dialogs.
3. **C1 to C3, the card selection model.** Selecting no longer swaps, new art goes to the selected card, and cards keep their positions when the grid changes. These are the most frequent frictions in planning, and each change is small.
4. **L1, panel tabs, with L3, L4 and A1.** The Cards tab needs the inspector from step 3. Reworking the panel rendering here also fixes the keyboard focus loss.
5. **S3 and S1, storage and the open frame.** Removes the silent loss of art on walls past about 30 cards and the duplicate saves.

Next after these: F2 (checks that fix), E1 (part names and wall map) and M1 (phone layout).
