import { PAVOL_AVATAR_LOGO, PAVOL_LOGO } from '@/lib/domains/publicDomainRouting';
import Image from 'next/image';

export function PavolWordmark({ avatar, title = 'Pavol Hejný' }: { readonly avatar: boolean; readonly title?: string }) {
    return (
        <>
            <Image src={avatar ? PAVOL_AVATAR_LOGO : PAVOL_LOGO} alt="" width={avatar ? 194 : 161} height={155} className="h-7 w-auto shrink-0" />
            <span>{avatar ? <>Pavol Hejný <sup>AI</sup></> : title}</span>
        </>
    );
}
