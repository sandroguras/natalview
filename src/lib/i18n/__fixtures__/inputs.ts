// Inputs for the English-output snapshots (a made-up chart: Lisbon, 3 June 1992, 07:40).
import type { ExportMeta } from '$lib/export/aiText';

export const FIX_DATE = [1992, 6, 3, 6 + 40 / 60] as const;
export const FIX_META: ExportMeta = { date: '1992-06-03', time: '07:40', offsetSeconds: 3600, tz: 'Europe/Lisbon', placeLabel: 'Lisbon, Portugal', lat: 38.7167, lon: -9.1333 };
export const FIX_WHEEL = '<svg viewBox="0 0 1000 1000"><circle r="10" fill="var(--metal)"/></svg>';
export const FIX_COLORS = { bg: '#0c0a12', bg2: '#15111d', panel: '#191422', line: '#3a3145', ink: '#efe6d4', dim: '#a2967f', faint: '#6d6456', metal: '#cda85f', fire: '#e5714c', earth: '#9db368', air: '#e4cf8a', water: '#67b7c2', soft: '#6fb4c4', hard: '#e5714c', glow: 'rgba(205,168,95,.13)' };
