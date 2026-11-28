// Map marker glyphs (24×24 stroke paths), shared by the Leaflet markers and the map legend.

/** Onshore oil well (derrick). */
export const WELL_PATHS = ["M8 21 12 3l4 18", "M9.3 15h5.4", "M10.4 10h3.2", "M5 21h14"];

/** Offshore platform: derrick on a deck, legs into the sea. */
export const OFFSHORE_PATHS = [
  "M9.5 10 12 3l2.5 7",
  "M4 10h16",
  "M7 10v8",
  "M17 10v8",
  "M2 20c1.7 0 1.7-1.5 3.3-1.5S7 20 8.7 20s1.7-1.5 3.3-1.5 1.7 1.5 3.3 1.5 1.7-1.5 3.4-1.5S20.3 20 22 20",
];

export function glyphSvg(paths: string[], size: number, stroke: string): string {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths
    .map((d) => `<path d="${d}"/>`)
    .join("")}</svg>`;
}
