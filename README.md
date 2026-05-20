# Kumihimo Pattern Maker

A web-based pattern designer for **kongoh gumi** (round Japanese braid) friendship-bracelet-style patterns. Pick colors, see the resulting woven pattern in real time, and export as PNG or SVG.

## Features

- **8 strand counts supported:** 8, 12, 16, 20, 24, 28, 32, 40
- **Real-time pattern preview** with diagonal weave visualization
- **Placement ring** showing strand arrangement
- **Smart color picker** with HSL wheel, hex/RGB inputs, and eyedropper (Chrome/Edge)
- **Dual color palettes:**
  - Auto-pasture: LRU cache of your 100 most recent colors
  - Personal palette: Curate up to 20 favorite colors
- **Clean exports:** PNG (2× resolution) and SVG formats
- **Persistent state:** Your palettes and settings are saved locally

## Usage

1. **Select strand count** from the dropdown (default: 16)
2. **Click setup cells** to assign colors (auto-advances through cells)
3. **Preview your pattern** in real time
4. **Export** as PNG or SVG when ready

## Pattern Math

This tool renders **Z-spiral kongoh gumi** using the formula:

```
cell[row][col] = strand_colors[(col + row) mod N]
```

- Alternating pairs (`XXOO XXOO...`) produce diagonal spiral stripes
- Single accent strands create clean diagonal lines
- Works for all supported strand counts

**Note:** Physical braiders using S-spiral disks should mirror the pattern horizontally.

## Browser Support

Latest 2 versions of Chrome, Edge, Firefox, and Safari. The eyedropper button appears only in browsers that support the EyeDropper API (Chrome/Edge).

## Local Development

No build step required. Just open `index.html` in a browser or serve via:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`

## Deployment

Deploy to GitHub Pages or any static hosting. No server-side code required.

## License

MIT
