import type { CSSProperties } from 'react';

export const PAVOL_CONTAINER_CLASS_NAME = 'mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12';

/** The approved Linen palette, shared by both personal domains and their standalone surfaces. */
export const PAVOL_COLORS = {
    PAPER: '#efe6dc',
    INK: '#352b25',
    ACCENT: '#803345',
    MUTED: '#6b493d',
    BORDER: '#c9b6a8',
    WARM: '#e5d8ca',
    HIGHLIGHT: '#d8cbb8',
    OFFSET: '#e1d3c4',
    RAISED: '#faf6f0',
    PANEL: '#f4ebe1',
    DEEP: '#2a201c',
    ON_DARK_MUTED: '#e4d7cc',
} as const;

export const PAVOL_SITE_STYLE = Object.fromEntries(
    Object.entries(PAVOL_COLORS).map(([role, color]) => [`--pavol-${role.toLowerCase().replaceAll('_', '-')}`, color]),
) as CSSProperties;
