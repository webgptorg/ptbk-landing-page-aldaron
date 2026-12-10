import { PAVOL_LAYOUT_METADATA, PAVOL_VIEWPORT } from '@/businesses/pavol/pavolMetadata';
import { PavolThemeBoundary } from '@/businesses/pavol/PavolThemeBoundary';

export const metadata = PAVOL_LAYOUT_METADATA;
export const viewport = PAVOL_VIEWPORT;

export default function CsPavolLayout({ children }: { children: React.ReactNode }) {
    return <PavolThemeBoundary>{children}</PavolThemeBoundary>;
}
