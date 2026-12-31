/** The instrument panels and their shortcuts in chart settings share the same choices. */
export const MODES = ['sky', 'progressed', 'arc'] as const;
export const SPANS = [30, 90, 365] as const;
export const LOTS = ['spirit', 'fortune'] as const;
export const YEAR_LENGTHS = [360, 365.25] as const;
export const NODE_ORDERS = ['late', 'early'] as const;
export type TunnelSpan = (typeof SPANS)[number];
export type ComparisonMode = (typeof MODES)[number];
