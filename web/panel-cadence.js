// Intervals are visible, uncovered time. Occasional visits begin at a panel
// boundary; a late visit schedules its next deadline from now, never catches up.
export const PANEL_CADENCE = Object.freeze({
  cta: 20 * 60 * 1000,
  dashboard: 29 * 60 * 1000,
  hardware: 15 * 60 * 1000,
  legacyDashboard: 29 * 60 * 1000,
  clock: 45 * 60 * 1000,
});
