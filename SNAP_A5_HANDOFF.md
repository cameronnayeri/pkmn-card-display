# Handoff: replace the snap prongs with the A5 bridge-beam latch

For the Claude working on the card frame builder (`cameronnayeri/pkmn-card-display`, source in `app/index.html`).
Read `HANDOFF.md` on the `fable-review` branch first for the project overview, rules and workflow.

## Why

The current snap-on front (`mech: 'snap'`) uses `prong()` / `prongSlot()`: a thin post with a diamond catch that bends to pass the slot.
Fronts print face down, so each prong is a stack of layers standing on the plate.
Bending it pulls those layers apart, and every test piece snapped at the first layer line above the plate, on the way in or out.

Cameron tested three replacement concepts.
**A5 won clearly.** The others either never clicked in or never came apart.
Ship A5 exactly as tested and don't retune its dimensions. If something has to change, ask Cameron first.

## What A5 is

On the back of the front, two short, thick posts hold a thin beam (0.8 mm thick, 18 mm long) between them.
The front prints face down, so the beam prints as a bridge between the post tops.
A diamond catch sits on the middle 5 mm of the beam.
Going in, the catch rides down a ramp in the backer and the beam bows sideways, within its own layers, which is PLA's strong direction.
Once seated, the catch sits under a 45 degree ledge.
Pulling the front off bows the beam the other way, so the front comes off by hand and can be put back on.
The posts flare out at 45 degrees where they meet the plate, which spreads the load on the first layer line.

The backer gets:
- clearance holes for the posts, countersunk to fit the flares;
- a neck slot for the beam;
- a relief gap behind the beam so it has room to bow;
- a pocket under a 45 degree ledge where the catch locks.

The sloped ledge means nothing in the backer overhangs either.

## Geometry (as tested; units mm)

Conventions match `prong()`:
- The plate underside is at `z = BT`. Features hang below it.
- `yc` is the feature centerline.
- `s = +1` when the catch faces +y (top edge of a cell), `s = -1` when it faces -y (bottom edge).
- `t = d.t` (clearance, 0.15 by default). `c = p.snapCatch`.

Every z value is written relative to `BT`, so it stays correct if `BT` grows above 6 (thicker sleeves).
The tested coupon had `BT = 6`.

| Name | Value | Meaning |
|---|---|---|
| `L` | 18.0 | beam length (between posts) |
| `hb` | 0.8 | beam thickness (in y) |
| `zb0` | `BT - 3.6` | beam bottom (beam and posts start here) |
| `zb1` | `BT - 1.0` | beam top (1 mm gap to the plate; the beam touches only the posts) |
| `e` | `c + t` | how far the catch sticks out past the beam face |
| `zw` | `BT - 2.7` | z of the catch tip |
| `zl` | `zw + e + 0.15` | z of the ledge (top of the pocket) |
| `rel` | `c + 0.45` | relief gap behind the beam |
| post | 3.0 (x) by 2.4 (y) | centered at `xc ± (L/2 + 1.5)` |
| flare | 0.8 | 45 degree flare at each post base |
| catch length | 5.0 | centered on the beam, `xc ± 2.5` |

**Tested catch: `c = 0.50`.** The `c = 0.30` version (A3) was worse. Set the `snapCatch` default to 0.50.

### Front (add to the front plate)

```js
// one latch, centred at x = xc, on the line yc; s = +1 catch toward +y, -1 toward -y
function latch(xc, yc, s, BT, c, t){
  const L=18, hb=0.8, zb0=BT-3.6, zb1=BT-1.0, e=c+t, zw=BT-2.7, f=yc+s*hb/2;
  const out=[];
  for(const px of [xc-L/2-1.5, xc+L/2+1.5]){
    out.push(box(px-1.5, yc-1.2, zb0, px+1.5, yc+1.2, BT+0.01));        // post
    out.push(flare(px-1.5, yc-1.2, px+1.5, yc+1.2, 0.8, BT, BT+0.01));   // 45 deg flare at the plate
  }
  out.push(box(xc-L/2, yc-hb/2, zb0, xc+L/2, yc+hb/2, zb1));             // beam (prints as a bridge)
  let pts=[[f-s*0.01, zb0+0.2], [f+s*e, zw], [f-s*0.01, zw+e+0.02]];     // diamond catch
  if(s<0) pts.reverse();                                                  // same winding rule as prong()
  out.push(prismYZ(xc-2.5, xc+2.5, pts));
  return out;
}
// hull of the post footprint at BT-f and the footprint grown by f at the plate; top extends it upward
const flare=(x0,y0,x1,y1,f,BT,top)=>hull([box(x0,y0,BT-f,x1,y1,BT-f+0.01), box(x0-f,y0-f,BT-0.01,x1+f,y1+f,top)]);
```

### Backer (cut from the backer)

```js
function latchSlot(xc, yc, s, BT, c, t){
  const L=18, hb=0.8, zb0=BT-3.6, e=c+t, zw=BT-2.7, zl=zw+e+0.15, rel=c+0.45, f=yc+s*hb/2;
  const far=yc-s*(hb/2+rel), w=e+0.35, out=[];
  const ys=(a,b)=>a<b?[a,b]:[b,a];
  for(const px of [xc-L/2-1.5, xc+L/2+1.5]){
    out.push(box(px-1.5-t, yc-1.2-t, zb0-0.4, px+1.5+t, yc+1.2+t, BT+1));        // post hole
    out.push(flare(px-1.5-t, yc-1.2-t, px+1.5+t, yc+1.2+t, 0.8, BT, BT+1));      // countersink for the flare
  }
  const [n0,n1]=ys(far, f+s*t);
  out.push(box(xc-L/2, n0, zl, xc+L/2, n1, BT+1));                               // neck: beam plus relief gap
  let pk=[[far, zb0-0.4], [f+s*(t+w), zb0-0.4], [f+s*(t+w), zl-w], [f+s*t, zl+0.01], [far, zl+0.01]];
  if(s<0) pk.reverse();
  out.push(prismYZ(xc-L/2, xc+L/2, pk));                                         // pocket, 45 deg ledge roof
  return out;
}
```

Check that `prismYZ` in the app wants counterclockwise (y,z) points, as `prong()` implies.
The two lists above are counterclockwise for `s = +1`.
If a latch comes out inside out or missing, the winding is the first thing to check.

For reference, the tested coupon was a 32 x 34 mm pair: one latch per edge, at `yc = 7` (catch toward -y) and `yc = 27` (catch toward +y), both centered at `x = 16`.
The Python that made it is `snap2.py` in Cameron's `Snap_concepts_test.zip` (function `conceptA`), if you need to compare.

## Where the latches go in `buildPanel`

Replace the `if(m==='snap')` block, which currently places two prongs per edge at `0.28·px` and `0.72·px`.

- **y:** keep the current lines, `cy + d.by/2` with `s = -1` (bottom edge of each cell) and `cy + d.py - d.by/2` with `s = +1` (top edge).
  With the default card (`by = 4.5`), the cut spans about `yc - 1.55` to `yc + 1.35`. That leaves about 0.7 mm to the cell edge and to the card pocket.
- **x:** use two latches per cell edge, mirrored about the cell center.
  A centered latch is not possible, because the bowtie key socket (`socket('h', cx + px/2, ...)`) sits at mid-edge, cut from `z = -1` to `1.8`.
  The latch pocket bottoms out at `BT - 4.0 = 2.0`, which leaves only one layer between the two.
  Each latch's footprint, including the countersinks, is `±12.95` in x.
  Center the left latch in the free span between the cell edge and the socket, then mirror it for the right:

  ```js
  const sockHalf = 4 + p.tol*0.8;                 // bowtie half-width across the edge (bowtie(c).Wd)
  const lo = 0.5, hi = d.px/2 - sockHalf - 1.0;   // keep 0.5 from the cell edge, 1.0 from the socket
  const xl = cx + (lo+hi)/2, xr = cx + d.px - (lo+hi)/2;
  ```

  At the default `px = 76`, `xl = cx + 16.7`.
  This needs `hi - lo ≥ 25.9`, so `px ≥ ~63`, which covers 66 mm cards and Yu-Gi-Oh size.
  For narrower cells, show a warning in the panel instead of building overlapping geometry.
  Use the same positions when keys and the frame are off, so fronts stay interchangeable.
- Nothing else is affected:
  - The keyholes are about 22 mm in from the top edge.
  - The vertical-edge sockets are at mid-height.
  - The front grip pocket (`grip()`) is past the card lip.

Four latches per card means about twice the push needed on Cameron's two-latch coupon. That is expected; mention it in the assembly notes.

## Other changes

1. Delete `SNAP`, `prong()` and `prongSlot()` once nothing else uses them.
2. In `DEF`, set `snapCatch: 0.50`. Change the field to `min: 0.3, max: 0.7, step: 0.05`. Hint text:
   "How far the latch catch hooks under the ledge. 0.50 is the tested default. Higher holds tighter. Use the latch test in Fit tests for a new filament."
3. **Fit tests:** replace `SNAP_TEST` / `snapTestParts` with latch test pairs at catch 0.40, 0.50 and 0.60.
   - Make each a 32 x 34 coupon with one latch per edge (exactly the tested layout).
   - Label them 40 / 50 / 60, engraved one layer deep (`markDepth()`), mirrored on the front's back and plain on the backer top.
   - Update the Fit tests README text (around line 1258, `'2) SNAP-ON FRONTS'`): press straight down to click, pull off by hand, repeat 10 times, pick the one that clicks firmly and survives.
4. **Debug hook:** update `window.__cf.snapTest()` (around line 1336) to the new pairs.
   Report the overlap volume between backer and front at lifts `0, 0.3, 0.6, 1.0, 1.5, 2.0, 2.5, 3.0, 3.6`.
5. Update the snap line in the assembly notes and the info text to describe the latch.
6. Update `HANDOFF.md` and `README.md` to say the snap is the bridge-beam latch, and why.

## How to verify

- **Fit by lift** (the coupon at `c = 0.50`, two latches, BT 6). Your numbers should match:

  | Lift (mm) | Overlap (mm³) |
  |---|---|
  | 0 and 0.3 | 0 (seated, no rattle force) |
  | 0.6 | about 1.27 |
  | 1.0 | about 2.3 |
  | 1.5 and 2.0 | about 2.6 (the click) |
  | 2.5 | about 2.1 |
  | 3.0 | about 0.25 |
  | 3.6 | 0 |

  A full 1x1 panel has four latches, so roughly double the coupon's values.
- **Printability:** run `tools/layers_strict.py` on the exported zip.
  - Expected: no FLOATING and no cantilever regions on fronts or backers.
  - The only bridges should be the 18 mm beams on the fronts, flagged as `bridge` at the beam's first layer.
- Every front and backer is watertight and a single body.
- Run the existing Playwright tests in `tests/`; they should all print `ERRS []`.
  Add one that switches to snap and checks that the panel builds and the Fit tests zip contains the three latch pairs.
- Then build (`python3 build/build.py`), commit and push `main`, and republish `build/artifact.html` to the existing artifact, as in `HANDOFF.md`.

## Don'ts

- Don't change the print orientation. The front prints face down so the card face is smooth from the bed.
- Don't thin the posts, shorten the beam or remove the flares. The beam length and thickness set how much it strains, and the old failures came from exactly that.
- No magnets, glue, pins or supports, per the project rules.
- No em dashes in UI text or docs.
