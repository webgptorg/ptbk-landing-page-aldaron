import { COMMERCIAL_TERMS } from './commercialTerms';

/** Shared by the homepage and the full FAQ. */
export const SOFTWARE_QUESTIONS = [
    [
        'Potřebujeme nový účetní program nebo jiný software navíc?',
        'Ne. Promptbook napojíme na systémy, které už používáte. I bez účetního programu může třeba dohledat faktury v e-mailu a uložit je do sdílené složky. O zaúčtování rozhodujete Vy nebo Vaše účetní.',
    ],
    [
        'Umíte propojit i starší programy?',
        'S řadou webových aplikací umí Promptbook pracovat přímo v prohlížeči, i když nemají rozhraní pro propojení s jinými systémy. U programů, které běží jen na počítači, nejdřív společně ověříme možnosti přístupu.',
    ],
] as const;

export const FAQ = [
    ...SOFTWARE_QUESTIONS,
    [
        'Jak funguje Business zdarma?',
        'Zkouška je na 14 dní bez platební karty a pouze pro Česko a Slovensko. Začne až vaším výslovným potvrzením po přípravě enginu. Zahrnuje 10 míst v komunitě Promptbook. Po skončení se nic automaticky nestrhne; placené pokračování objednáte zvlášť. Překročení nebo skončení licence upozorní na stav, ale nezablokuje práci enginu. AI a případný server hradíte zvlášť.',
    ],
    [
        'Musím umět programovat?',
        'Pro běžné ovládání ne. Technické nastavení a připojení vašich systémů může vyřešit partner. Vy určíte práci, pravidla a hranice schvalování.',
    ],
    [
        'Čím se agenda liší od chatbota?',
        'Chat obvykle začíná otázkou. Agenda má vymezenou dlouhodobou práci a reaguje na další podklady nebo naplánované úkoly. Není potřeba znovu popisovat každý jednotlivý krok.',
    ],
    [
        'Funguje to i s vypnutým notebookem?',
        'Ano, pokud engine běží na jiném dostupném stroji, například na vašem serveru. Když vypnete přímo počítač s enginem, zastaví se i jeho práce.',
    ],
    [
        'Co když AI udělá chybu?',
        'Nastavíte oprávnění a schvalování citlivých kroků, počítáte s kontrolou výstupů a řešením výjimek. Autonomie neznamená bezchybnost ani převzetí odborné odpovědnosti.',
    ],
    [
        'Kam jdou naše data?',
        'Pracovní kontext a soubory jsou ve Vašem prostředí. Aplikace a engine spolu komunikují end-to-end šifrovaně; relay ani centrální backend tento pracovní obsah nedešifrují. Účet a předplatné jsou oddělené. Externí modely a připojené nástroje dostávají vstupy, které jim Vaše agenda odešle.',
    ],
    [
        'Mohou si agenti měnit naše pravidla?',
        'Postupy a znalosti mohou zlepšovat jen v mezích, které jim určíte. Pevné cíle, zákazy a hranice schvalování sami nemění, ani při opravě nebo aktualizaci. Můžete také uzavřít celé zadání agenta proti automatickému přepisování. Pevná pravidla měníte Vy.',
    ],
    [
        'Mohu si své agenty a práci odnést?',
        'Ano. Agenti, úkoly, konverzace a nastavení jsou čitelné soubory ve vašem projektu. Můžete je otevřít běžným editorem, zálohovat a přenést. Promptbook při dokončených změnách standardně vytváří Git historii, takže vidíte i předchozí verze.',
    ],
    [
        'Mohu změnit AI nebo použít lokální model?',
        'Ano. Podporované modely můžete měnit i kombinovat podle úkolu, třeba GPT a Claude. Role, pravidla a soubory zůstávají ve Vašem projektu. U lokálního modelu ověřte vhodnost pro danou práci, nároky na hardware a podporu nástrojů. Připojené služby mohou přijímat data i při použití lokálního modelu.',
    ],
    [
        'Jak svou agendu ovládám?',
        'Projekt můžete spravovat na dálku v aplikaci Promptbook. Zahrnují ji všechny komerční licence i zkouška Business. Pokud používáte jen veřejně dostupný engine, máte k dispozici lokální Console v terminálu nebo v desktopové aplikaci na počítači s enginem.',
    ],
    [
        'Jak získám další zkoušku Business slíbenou prvním uživatelům?',
        'Pokud jste patřili mezi první uživatele a slíbili jsme Vám další zkoušku, napište nám z e-mailu původního účtu na jiri@ptbk.io. Domluvíme se s Vámi na jejím spuštění.',
    ],
    [
        'Co když aplikaci zavřu nebo ztratím spojení?',
        'Engine pokračuje na svém dostupném stroji podle zadaných pravidel i po zavření aplikace, odhlášení nebo ztrátě zařízení. Nedostupné spojení samo o sobě neznamená zastavený projekt. Ruční pauza přeruší automatickou práci, ale ponechá chat a ovládání dostupné; zastavení ukončí běh enginu.',
    ],
    [
        'Jak fungují automatické aktualizace?',
        'Ve výchozím nastavení engine ve volné chvíli instaluje stabilní opravné a menší verze v rámci stejné hlavní verze. Automatiku můžete vypnout nebo připnout verzi. Předběžná vydání se sama nezapínají; pokud už na jednom jste, postupujete po něm ke stabilní verzi a pak zůstáváte na stabilních vydáních. Ruční pauza i zastavení zůstávají platné.',
    ],
    [
        'Jak začnu na vlastním serveru?',
        'Návody nabízejí instalaci na podporovaný Ubuntu server i postup s vaším lokálním AI nástrojem přes SSH. Potom se přihlásíte ke své AI a nastavíte první agendu. Přihlášení dokončujete vy v chráněném rozhraní nebo terminálu; hesla ani kódy neposílejte do běžného chatu. S nasazením může pomoci partner.',
    ],
    [
        'Je engine zdarma?',
        'Veřejný kód má vlastní licenční podmínky. Samostatný vývoj a neprodukční testování jsou bez licenčního poplatku podle licence dané verze. Produkční použití se řídí právy konkrétní verze a případnou komerční licencí Start či Business.',
    ],
    ['Co znamená jeden projekt?', COMMERCIAL_TERMS.instance],
    ['Jak se počítají odborní agenti?', COMMERCIAL_TERMS.specialists],
    ['Kdo je ovládající uživatel?', COMMERCIAL_TERMS.users],
    ['Co je instance harnessu?', COMMERCIAL_TERMS.harnesses],
    ['Co je oddělený webový profil?', COMMERCIAL_TERMS.browserProfiles],
    ['Jak se účtují rozšíření Businessu?', COMMERCIAL_TERMS.expansion],
    ['Mohu zůstat na Startu nebo změnit plán?', COMMERCIAL_TERMS.planChanges],
    [
        'Znamená 24/7 provoz i podporu v noci?',
        'Ne. Business má první věcnou reakci do 16 pracovních hodin v definovaném pracovním okně, nikoli nepřetržitou pohotovost, garanci opravy nebo dostupnosti. Podrobnosti jsou v ceníku.',
    ],
    [
        'Kdo nám řešení nasadí?',
        'S naším týmem vyberete jednu agendu, ověříte přístupy a domluvíte pravidla. Projekt zprovozníme u Vás a na přání se dál staráme o jeho chod. Se samostatnou licencí si nasazení zajistíte sami nebo s partnerem.',
    ],
] as const;
