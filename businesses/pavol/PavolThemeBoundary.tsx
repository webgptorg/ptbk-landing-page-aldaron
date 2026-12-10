import type { ReactNode } from 'react';
import { PAVOL_SITE_STYLE } from './layout';
import './pavolThemeFonts.css';
import './pavolTheme.css';

/** Theme both localized route trees, including their internal URLs in local previews. */
export function PavolThemeBoundary({ children }: { readonly children: ReactNode }) {
    return <div className="pavol-theme" style={PAVOL_SITE_STYLE}>{children}</div>;
}
