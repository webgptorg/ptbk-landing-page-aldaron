import type { CSSProperties } from 'react';

export const PAVOL_CONTAINER_CLASS_NAME = 'mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12';

/** The selected cyan drop palette, shared by both personal domains and their standalone surfaces. */
export const PAVOL_COLORS = {
    PAPER: '#faf8f3',
    INK: '#163b48',
    ACCENT: '#006474',
    MUTED: '#426872',
    BORDER: '#d1e0e1',
    WARM: '#eaf2ef',
    HIGHLIGHT: '#69dce3',
    OFFSET: '#c0e9ed',
    RAISED: '#fffdfa',
    PANEL: '#f1f5f2',
    DEEP: '#0e2833',
    ON_DARK_MUTED: '#d8ebed',
} as const;

export const PAVOL_SITE_STYLE = Object.fromEntries(
    Object.entries(PAVOL_COLORS).map(([role, color]) => [`--pavol-${role.toLowerCase().replaceAll('_', '-')}`, color]),
) as CSSProperties;
