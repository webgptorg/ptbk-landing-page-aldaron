import { notFound } from 'next/navigation';
import { PavolAvatarLegalPage } from '@/businesses/pavol/PavolAvatarLegalPage';
import { getAvatarLegalEditions, isAvatarLegalEdition, isAvatarLegalKind, loadAvatarLegalDocument } from '@/lib/legal/productLegalAvatar';
export function generateStaticParams() { return getAvatarLegalEditions(); }
export async function generateMetadata({ params }: { params: Promise<{ kind: string; version: string }> }) {
    const {kind,version} = await params;
    if (!isAvatarLegalKind(kind) || !isAvatarLegalEdition(kind, version)) return {};
    const value = loadAvatarLegalDocument(kind, 'en', version);
    return { title: value.title, alternates: { canonical: 'https://pavolhejny.com' + value.path }, robots: { index: false, follow: true } };
}
export default async function Page({ params }: { params: Promise<{ kind: string; version: string }> }) {
    const {kind,version} = await params;
    if (!isAvatarLegalKind(kind) || !isAvatarLegalEdition(kind, version)) notFound();
    return <PavolAvatarLegalPage language="en" kind={kind} version={version} />;
}
