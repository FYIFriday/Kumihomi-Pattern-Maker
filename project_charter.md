# **Kumihimo Pattern Maker — Project Charter**

## **Overview**

A web-based pattern designer for **kongoh gumi** (round Japanese braid) friendship-bracelet-style patterns. The user picks a strand count and colors; the app renders the resulting woven pattern in real time and exports it as PNG or SVG.

**Repo:** `Kumihimo-Pattern-Maker` **Deployment target:** GitHub Pages (static site, client-side only — no server, no API keys, no build pipeline required to render). **Owner:** Friday Jones **Status:** Phase 1 (MVP) scope below; Phase 2 items listed but explicitly out of scope for first ship.

---

## **Why this exists**

Existing kumihimo pattern generators (craftdesignonline.com, friendship-bracelets.net's K-series, several browser apps) are functional but UX-hostile: cluttered color pickers, no persistent palette, awkward strand-count switching, no clean export. Users want to *design a pattern and download an image* — that is the entire job. The MVP optimizes ruthlessly for that path.

---

## **Phase 1 (MVP) scope**

### **1\. Strand count**

Dropdown selector with exactly these values: **8, 12, 16, 20, 24, 28, 32, 40**

Default on first load: **16** (most common kit size).

Changing strand count resets the strand-color array but preserves both color pastures (LRU and personal).

### **2\. The braid math**

Standard **Z-spiral kongoh gumi**. Single rendering function:

cell\[row\]\[col\] \= strand\_colors\[(col \+ row) mod N\]

Where `N` \= strand count, `row` \= 0-indexed from top, `col` \= 0-indexed left-to-right. The pattern repeats vertically every `N` rows.

**Why this is correct:** Z-spiral kongoh gumi shifts the visible strand arrangement one position per move-cycle. The above formula reproduces:

* Spiral stripes from `XXOO XXOO…` setups  
* A single-strand accent traces a clean diagonal  
* Group-of-4 color blocks produce wider diagonal bands

This holds for all supported strand counts (8, 12, 16, 20, 24, 28, 32, 40). Non-multiple-of-4 counts (12, 20, 28\) work identically — the formula doesn't care.

**Out of scope for Phase 1:** S-spiral toggle, alternative braid structures (Edo Yatsu, Hira Nami, etc.), beaded patterns, multi-section color changes along braid length.

### **3\. Setup input UI**

Always **2 setup rows** (documented assumption — see Phase 2 if this needs to vary).

The 2 rows display the strand-color ring laid out linearly:

* Row 1: strands `0` through `N/2 - 1` (top half of disk)  
* Row 2: strands `N/2` through `N - 1` (bottom half of disk)

These are the inputs. The rendered pattern below is read-only — it updates in real time from the setup rows.

**First-load behavior:** All setup cells start as a neutral placeholder color (e.g., light gray `#E5E5E5`). The first setup cell (row 1, col 0\) auto-opens the color picker on page load. No explanatory text, no modal, no tour. Users figure it out by doing — the affordance is the auto-opened picker.

### **4\. Placement ring**

Circular SVG visualization to the side of the rendered pattern. Shows N wedges arranged clockwise, each filled with the corresponding strand's current color. Updates live when any setup cell changes.

Wedge order: strand 0 at 12 o'clock, proceeding clockwise.

The ring is **read-only**. It's a reference view, not an input. (If users request it, we can make wedges clickable in Phase 2.)

### **5\. Rendered pattern**

Grid below the setup rows. Each cell is rendered as a **parallelogram** (skewed square) to produce the classic "tilted brick wall" diagonal-weave look characteristic of kumihimo charts.

* Width: N cells  
* Height: configurable, default **32 rows**, user-adjustable via numeric input (min 8, max 200\)  
* Export default: always uses the 32-row default regardless of current display setting (so screenshots are consistent)

The parallelogram skew: each row is offset by half a cell horizontally relative to the row above (alternating direction or consistent — choose consistent for simplicity). CSS `transform: skewX(-15deg)` on each cell, or SVG polygons. SVG is preferred because it's what we export.

### **6\. Color picker**

Clicking any setup cell opens an inline color picker (positioned near the cell, not a modal). The picker must include:

* **Color wheel / HSL selector** (the main visual selector)  
* **Hex code input field** (text input, accepts `#RRGGBB` or `RRGGBB`)  
* **RGB inputs** (three numeric fields, 0–255)  
* **Eyedropper button** (progressive enhancement — render the button only if `window.EyeDropper` exists; hide entirely otherwise, no error states)  
* **Confirm** and **Cancel** buttons

On confirm:

1. The chosen color is applied to the strand  
2. The color is added to the auto-pasture (see §7)  
3. The picker closes and focus advances to the next setup cell (which auto-opens — this creates the smooth "pick, advance, pick, advance" flow described in the brief)

Auto-advance stops at the last setup cell. After the last cell, the picker just closes without advancing.

**Library recommendation:** Use a small, dependency-free color picker, or `iro.js` (well-maintained, \~12KB, supports all the above except eyedropper which we add separately). Avoid heavy options like `react-color`. If implementing from scratch is preferred, that's fine — the visual selector is the only complex part.

### **7\. Color pastures (the big UX bet)**

Two distinct palettes, both visible from every color picker invocation:

**Auto-pasture (LRU, 100 cells, 10×10 grid):**

* Every color confirmed via the picker is added to this pasture  
* Eviction policy: **LRU** — when a color is re-clicked, it moves to position 0 (most recent); when capacity (100) is exceeded, the least-recently-used color falls off  
* Persists across browser sessions via `localStorage`  
* Visible in every color picker as a 10×10 grid of clickable swatches

**Personal pasture (user-curated, 20 cells, 10×2 grid):**

* Visually separated from the auto-pasture (different background, small gap, label "My Colors")  
* Each cell in the auto-pasture has a small `+` button on hover/focus that copies that color into the personal pasture  
* Each cell in the personal pasture has an `×` button on hover/focus to remove it  
* No eviction — the user controls it manually; if they try to add a 21st color, show a brief toast: "Personal palette full — remove a color first"  
* Persists across browser sessions via `localStorage`

**Both pastures are global** — one shared instance across the whole app, not per-strand.

**localStorage schema:**

json

{

  "kumihimo.autoPasture": \["\#FF0000", "\#00FF00", ...\],   // MRU first

  "kumihimo.personalPasture": \["\#FF0000", "\#0000FF", ...\],

  "kumihimo.rowCount": 32

}

On localStorage parse failure (corruption, manual edit, quota), fall back to empty pastures and log a console warning. Don't surface errors to the user.

### **8\. Export**

Two export buttons: **Save as PNG** and **Save as SVG**.

Both export the rendered pattern grid only (not the setup rows, not the placement ring, not the UI chrome).

* **PNG:** Render via canvas. Use the 32-row default size. Resolution: 2× device pixel ratio for sharpness. Filename: `kumihimo-{N}strand-{timestamp}.png`  
* **SVG:** Direct serialize of the SVG pattern element. Filename: `kumihimo-{N}strand-{timestamp}.svg`

**Why no JPG:** PNG handles flat hard-edged color geometry losslessly with smaller file sizes for this content type; JPG would introduce visible compression artifacts at color boundaries. SVG is infinitely scalable and tiny — better for crafters who want to zoom in. JPG offers no benefit here and would degrade output quality.

Download trigger: standard `<a download>` with object URL, then revoke the URL. No server round-trip.

### **9\. Tech stack**

* **Plain HTML \+ CSS \+ vanilla JavaScript (ES2020+).** No framework. No build step. No bundler.  
* **SVG** for the rendered pattern and placement ring (not canvas — we need to export SVG anyway and DOM-based SVG simplifies hit-testing if interactivity is added later)  
* **Canvas** only as a transient render target for PNG export  
* Single `index.html` \+ `styles.css` \+ `app.js` at repo root, deployable to GitHub Pages with zero configuration  
* No external runtime dependencies except optionally `iro.js` (loaded from CDN with SRI hash, or vendored into `/lib`)

**Browser support target:** Latest 2 versions of Chrome, Edge, Firefox, Safari. Mobile Safari and Chrome Android should work for viewing and basic editing; touch optimization is Phase 2\.

### **10\. Project structure**

Kumihimo-Pattern-Maker/

├── index.html

├── styles.css

├── app.js

├── lib/

│   └── (iro.js if vendored)

├── README.md

├── LICENSE

└── .github/

    └── workflows/

        └── (optional: linter, not required for MVP)

### **11\. Acceptance criteria (Phase 1 done \= all of these are true)**

* Selecting any of the 8 strand counts produces a correctly-sized setup row pair, placement ring, and rendered pattern  
* Setting up `XXOO XXOO…` (alternating pairs) at any strand count produces clean diagonal spiral stripes  
* Setting up 7 of one color and 1 of another (8-strand) produces a single-strand diagonal accent line  
* Color picker opens automatically on first setup cell on page load  
* Confirming a color in the picker auto-advances to the next setup cell  
* Eyedropper button appears in Chrome/Edge, is hidden in Safari/Firefox  
* Auto-pasture accumulates colors and evicts LRU when capacity is exceeded  
* Personal pasture supports add via `+` and remove via `×`  
* Both pastures persist across page reloads  
* PNG export downloads a sharp, correctly-colored image of the rendered pattern  
* SVG export downloads a valid SVG that renders identically in a browser  
* Row count is user-adjustable; export always uses 32 rows regardless of current view  
* Site loads and functions on GitHub Pages with no console errors  
* Site loads and functions when served from a `file://` URL for local testing

---

## **Phase 2 (post-MVP, not in initial scope)**

These are documented so they don't sneak into Phase 1, and so future-Friday or future-Claude-Code has a queue:

* S-spiral toggle (mirror Z-spiral math: `(col - row) mod N`)  
* Alternative braid structures (Edo Yatsu, Hira Nami, Kara, etc.)  
* Color change along braid length (multi-section patterns)  
* Click-to-cycle on placement ring wedges (alternative to setup-row clicking)  
* Touch-optimized mobile controls  
* Pattern save/load via shareable URL (encode setup in URL hash)  
* Named color palettes (DMC floss number lookup, e.g., "DMC 310 Black")  
* Print-friendly stylesheet  
* Undo/redo  
* Pattern gallery (community uploads — would require a backend, so this is far-future)

---

## **Open questions for Claude Code to flag, not silently decide**

If Claude Code hits any of these during implementation, it should **stop and ask** rather than guess:

1. **Color picker library choice.** If `iro.js` feels too heavy or its API doesn't play well with the auto-advance flow, propose an alternative before integrating.  
2. **Parallelogram cell geometry.** If the half-cell offset rendering doesn't match the visual reference (the example image Friday provided), iterate on the skew angle and offset until it does — but flag if it requires changing the underlying data model.  
3. **Performance at 40 strands × 200 rows.** That's 8,000 cells. If interactive re-render lags, ask before introducing virtualization or render-on-demand strategies.  
4. **localStorage quota.** Pastures should never approach 5MB, but if quota errors occur, ask before designing a cleanup strategy.

---

## **Out of scope, full stop**

* Any backend, database, or user accounts  
* Any analytics, telemetry, or third-party scripts beyond the optional color picker library  
* Any pattern verification against physical braiding (we render the standard Z-spiral; real braiders who use S-spiral disks will know to mirror — that's documented in the README, not engineered around)  
* Any "pattern matching" features (image upload → braid pattern). Different project.  
* Internationalization. English-only for v1.

---

## **References (for the implementer's understanding, not user-facing)**

* Elliott C. Evans, *Kumihimo Braid Structures* handout (2009) — physical move definitions for kongoh gumi and related braids: [https://ee0r.com/misc/handouts.pdf](https://ee0r.com/misc/handouts.pdf)  
* Craft Design Online's Kongoh-gumi pattern designer — UX reference (what we're improving on): [https://craftdesignonline.com/kumihimo/kongoh-gumi-friendship-bracelets/](https://craftdesignonline.com/kumihimo/kongoh-gumi-friendship-bracelets/)  
* Rosalie Neilson, *The Lattices of Kongoh Gumi* — confirms 16-element pair-group structure  
* The braid math in §2 was verified against expected outputs (spiral from `XXOO` setup, diagonal-line from single accent) before this charter was written.

---

## **License**

MIT

