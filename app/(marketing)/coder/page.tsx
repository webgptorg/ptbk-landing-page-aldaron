import { CoderPage } from '@/businesses/new/coder/CoderPage';
import { newPageMetadata } from '@/businesses/new/newMetadata';

export const metadata = newPageMetadata(
    'coder',
    'Průběžná údržba kódu pro vývojáře',
    'Jak Promptbook ve vlastním repozitáři hledá rozdíly mezi specifikací a kódem, opravuje chyby a doplňuje testy. Vyzkoušejte ho ve svém projektu.',
);

export default CoderPage;
