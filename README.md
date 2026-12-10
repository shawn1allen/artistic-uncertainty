# Artistic Uncertainty

An interactive probability experiment that paints randomized grids, compares
multiple runs, and turns the resulting behavior into readable statistics.

## Features

- Configurable grid size, run count, colors, and animation speed
- Parallel simulation runs with pause, resume, and reset controls
- Optional stop condition after a square receives two paint drops
- Live completion, drop-count, and maximum-density metrics
- Color distribution and per-run comparison data
- Responsive layout with reduced-motion support

## Development

```bash
npm install
npm start
```

The app runs at `http://localhost:3000`.

## Validation

```bash
npm test -- --watchAll=false
npm run build
```
