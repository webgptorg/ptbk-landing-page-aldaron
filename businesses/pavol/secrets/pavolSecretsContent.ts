import type { SupportedHomepageLanguage } from '@/lib/homepage-language';

export const PAVOL_SECRETS_CONTENT: Record<SupportedHomepageLanguage, {
    readonly metaTitle: string; readonly metaDescription: string; readonly eyebrow: string; readonly title: string;
    readonly lead: string; readonly requestLead: string; readonly how: readonly string[]; readonly fingerprint: string;
    readonly secret: string; readonly secretHint: string; readonly hide: string; readonly note: string; readonly noteHint: string;
    readonly purpose: string; readonly purposeHint: string; readonly name: string; readonly contact: string; readonly optional: string;
    readonly submit: string; readonly submitting: string; readonly retry: string; readonly another: string; readonly loading: string;
    readonly expires: string; readonly encrypted: string; readonly limits: string; readonly requestFrom: string; readonly unsupported: string;
}> = {
    cs: {
        metaTitle: 'Bezpečně předat tajemství · Pavol Hejný',
        metaDescription: 'Pošlete Pavlovi heslo, API klíč nebo jiný citlivý údaj šifrovaně přímo z prohlížeče.',
        eyebrow: 'Secrets',
        title: 'Bezpečně předat tajemství',
        lead: 'Heslo, API klíč nebo jiný přístupový údaj sem vložte místo e-mailu či chatu. Pavol ho uvidí ve své administraci, žádný odkaz mu nemusíte přeposílat.',
        requestLead: 'Pavol vás požádal o následující údaj. Odkaz platí pro jedno odeslání.',
        how: [
            'Obsah se zašifruje už ve vašem prohlížeči veřejným klíčem Pavla. Na server odchází jen šifra.',
            'Dešifrovat ho může pouze Pavol svým soukromým klíčem, který server nezná.',
            'Stránka nemá analytiku ani nahrávání relace a obsah se nikam neukládá ve vašem prohlížeči.',
        ],
        fingerprint: 'Otisk klíče příjemce',
        secret: 'Tajemství',
        secretHint: 'Například heslo, API klíč nebo přístupové údaje. Nejvýše 16 000 znaků.',
        hide: 'Skrýt při psaní',
        note: 'Poznámka k tajemství',
        noteHint: 'Volitelné. Také se šifruje – třeba k čemu údaj patří nebo kdy vyprší.',
        purpose: 'Účel',
        purposeHint: 'Volitelné, nešifruje se. Pavol podle něj pozná, o co jde.',
        name: 'Vaše jméno',
        contact: 'Kontakt',
        optional: 'volitelné',
        submit: 'Zašifrovat a odeslat',
        submitting: 'Šifruji a odesílám…',
        retry: 'Zkusit odeslat znovu',
        another: 'Poslat další tajemství',
        loading: 'Připravuji šifrování…',
        expires: 'Odkaz platí do',
        encrypted: 'Šifrováno v prohlížeči',
        limits: 'Jméno, kontakt a účel se ukládají nešifrovaně jako metadata. Samotné tajemství a poznámka jen v šifrované podobě.',
        requestFrom: 'Požadavek',
        unsupported: 'Tento prohlížeč nepodporuje potřebné šifrování. Otevřete stránku v aktuálním prohlížeči.',
    },
    en: {
        metaTitle: 'Share a secret securely · Pavol Hejný',
        metaDescription: 'Send Pavol a password, API key or other sensitive detail, encrypted directly in your browser.',
        eyebrow: 'Secrets',
        title: 'Share a secret securely',
        lead: 'Paste a password, API key or other credential here instead of email or chat. Pavol will see it in his administration; you do not need to send him any link.',
        requestLead: 'Pavol asked you for the following detail. This link works for one submission.',
        how: [
            'The content is encrypted in your browser with Pavol’s public key. Only ciphertext leaves your device.',
            'Only Pavol can decrypt it, with a private key the server does not know.',
            'This page has no analytics or session recording, and nothing is stored in your browser.',
        ],
        fingerprint: 'Recipient key fingerprint',
        secret: 'Secret',
        secretHint: 'For example a password, API key or login details. At most 16,000 characters.',
        hide: 'Hide while typing',
        note: 'Note about the secret',
        noteHint: 'Optional and also encrypted – for example what it is for or when it expires.',
        purpose: 'Purpose',
        purposeHint: 'Optional and not encrypted, so Pavol can tell what it is about.',
        name: 'Your name',
        contact: 'Contact',
        optional: 'optional',
        submit: 'Encrypt and send',
        submitting: 'Encrypting and sending…',
        retry: 'Try sending again',
        another: 'Send another secret',
        loading: 'Preparing encryption…',
        expires: 'Link valid until',
        encrypted: 'Encrypted in your browser',
        limits: 'Name, contact and purpose are stored unencrypted as metadata. The secret and note are stored only encrypted.',
        requestFrom: 'Request',
        unsupported: 'This browser does not support the required encryption. Please open the page in a current browser.',
    },
};
