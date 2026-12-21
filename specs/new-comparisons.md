# Srovnání alternativ

## Revize 21. prosince 2026 — aktuální pravidla

Redakčním zdrojem pravdy je [Google Sheet – Promptbook vs srovnání](https://docs.google.com/spreadsheets/d/1DpH8WETLvaEUnvUtO9OYWr6L64ltTgOfs8zxmpDrGzE/edit?gid=1158359195), list Srovnání. `businesses/new/sheetComparisonData.ts` je veřejný, verzovaný výřez aktuální tabulky načtené 21. 12. 2026 (66 produktů včetně Promptbooku, podklady kontrolovány 20. 12.). Znovu načíst buňky i poznámky/odkazy a aktualizovat snapshot při každé redakční aktualizaci. Nezveřejňovat interní skóre podobnosti, cenu nasazení ani další interní informace. Anglické znění je překlad českých hodnot.

- Pět přímých odkazů v patičce a kartách: OpenClaw, n8n, Microsoft Copilot Studio, Claude Managed Agents, UiPath Automation Suite; dalších 60 odkazů v rozbalení. Výběr je redakční, nikoli žebříček kvality.
- Přehled zachovává karty, vodorovnou tabulku a vizuální zvýraznění Promptbooku. Na výchozí tabulce pět konkurentů, volitelně další produkt či všechny. Detail pro každý řádek, metadata, sitemap a poradce používají stejný výřez. Staré odkazy Paperclip a Google Workspace přesměrovat na přehled, protože tyto produkty nejsou v aktuálním listu (neztotožňovat odlišné varianty).
- Jeden sloupec Promptbooku podle zdroje, s odkazem na samostatnou licenci. Nepřisuzovat automaticky vlastnosti různým licencím. Příklady licenčních cen ponechat v původních měnách z tabulky, protože jde o různě strukturované texty s jednotkami a kvalifikacemi, bez případně zavádějícího přepočtu. Cenu firemního řešení nezveřejňovat ani nedávat poradci.
- Zachovat Ano / Ne / Částečně / Neověřeno / Dle aplikace / Mimo rozsah; Neověřeno neznamená ne. Slovní rozdíl bez hodnoty nezastupovat marketingovým tvrzením. Řádky rozsahu, hostingu a uložení dat, datum kontroly i odkazy z poznámek buněk uvést s odpovídajícími kvalifikacemi; nejde o praktické testování. Nepopisovat BUSL jako OSI open source ani vlastní běh enginu jako plně offline zpracování modelu.
- Poradce používá shodné hodnoty a odkazy, bez živého prohlížení a bez ceny nasazení. Posílat pouze lokalizovaný kontext a omezený počet zdrojů; další odkazy jsou v detailu.

Následující historické revize dokumentují předchozí katalog a chování; v případě konfliktu platí pravidla výše.

## Revize 16. prosince 2026: firemní automatizace a IT

Přehled i patička staví do popředí alternativy pro automatizaci firemních agend: n8n, Make, Microsoft Copilot Studio, Google Workspace a Paperclip; vlastní řešení a člověk zůstávají samostatné přístupy. Od navazující revize 16. prosince jsou všechny nástroje ihned viditelné v kartách i podrobné tabulce, ve firemním pořadí. Výrazné upozornění nahoře a na detailech ostatních nástrojů vysvětluje, že nejde o zaměnitelné produktové kategorie; jejich detailové URL a data poradce se zachovávají. Toto rozdělení je redakční prioritou, nikoli tvrzením, že ostatní nástroje nejsou použitelné ve firmách. Tabulka ve výchozím pohledu upřednostňuje umístění enginu a dat, hranice důvěry, přístupy, integrace a modely; ceny a zdroje odpovídají právě zobrazeným sloupcům. Úvod klade otázky pro prověření nasazení, přístupů, údržby a pilotu, nikoli nedoložené sliby o SSO, auditu nebo SLA. Revize nemění ověřené hodnoty, zdroje ani data jejich kontroly.

Patička webu má v češtině i angličtině sekci **Promptbook versus**. Nadpis přehledu, jeho metadata, první odkaz i návrat z detailu používají název **Promptbook versus**; nejde o úplný seznam nástrojů. První odkaz vede na společnou tabulku `/[locale]/srovnani`, následuje šest přímých odkazů. Každá alternativa má vlastní stránku `/[locale]/srovnani/{slug}`. Z tabulky se na detail přechází přes název nástroje. Záhlaví detailu vede zpět na společnou tabulku.

Detail začíná dvěma konkrétními situacemi, kdy zvolit Promptbook a kdy druhý nástroj. Kompaktní tabulka ukazuje vlastní provoz, práci při vypnutém počítači, umístění dat, AI modely a plánované úlohy. V každém detailu je zvýrazněn jeden doložitelný rozdíl ve prospěch Promptbooku. U alternativ s vlastním provozem porovnává ukládání úkolů a chatů jako souborů projektu v Gitu. Stavy mají ikonu i text a podmínka je vidět přímo v buňce. Delší vysvětlení je rozbalitelné pod tabulkou.

Společná tabulka má jeden řádek pro každý parametr a jeden sloupec pro každý nástroj. První dva sloupce patří Promptbook App a Promptbook Open Source, vizuálně odděleným od alternativ. Přehled sdílí technické hodnoty s detaily. Cena, účtovací jednotka, příklad kapacity a licence mají vlastní řádky. Ceny uvádějí příklady tarifů s odkazy na zdroje. U veřejného enginu platí podmínky licence konkrétní verze. Posuvná oblast má přístupný název. Na desktopu názvy sloupců a parametrů zůstávají při posunu viditelné.

Na mobilu se hlavička přehledu i detailu posouvá se stránkou, aby při posouvání nezakrývala nadpis. Tabulka má vodorovný posuv a připnutý sloupec parametrů. Výšku obsahu neomezuje vnitřní svislý posuv. Kompaktní záhlaví tabulky se posouvá se stránkou.

## Podklady a aktualizace

Revize cen 11. listopadu 2026 přesouvá cenové zdroje z jednotlivých buněk do rozbalovacího seznamu pod tabulkou. Odkazy přes názvy nástrojů nadále vedou na podrobná srovnání se zdroji. Přepínač nad přehledem zachovává původní měny nebo převádí číselné ceny do Kč v češtině a USD v angličtině. Názvy tarifů, měsíční období, roční závazek a spotřební účtování se nemění. Fixní česká a anglická nabídka Promptbooku zůstává zachována. Číselné ceny a jejich původní znění vznikají společně v `comparisonPrices.ts`; nepřepočítávají se parsováním hotového textu. Převod používá datovaný kurz ČNB z 11. 11. 2026 (USD 21,91 Kč, EUR 24,38 Kč), má značku ≈ a pod tabulkou datum, hodnoty i zdroj kurzu. Jde o snapshot stejně jako u cenových podkladů, ne živý kurz. Neupravuje modelový kurz kalkulačky ani účtované ceny.

- Promptbook se posuzuje podle [Rebornu](https://github.com/webgptorg/promptbook/blob/1292ef33153efe17ea2886f1d2a569ff6c3c0e9e/README.md). Hostitel enginu může být počítač, firemní server nebo VPS. Externí modely a služby dostávají potřebné vstupy, lokální model závisí na adaptéru a úloze.
- Cloudová služba může pokračovat bez desktopu a zároveň potřebovat jeho dostupnost pro místní akce. Lokální konektor, běh agenta a místo zpracování modelem jsou samostatné vlastnosti.
- Vlastní provoz nabízejí také OpenClaw, n8n a Paperclip. Claude Code a Codex lze porovnat jako samostatné nástroje i zapojit do Promptbooku. Gemini pro Google Workspace je nástupce názvu Duet AI, Workspace Studio pokrývá automatizace.
- Každý detail odkazuje na primární zdroje a uvádí skutečné datum jejich kontroly. Doporučení vhodnosti vychází z typu práce a provozních potřeb. Ceny, výkon a bezpečnostní garance do tabulky patří pouze s odpovídajícím podkladem.

## Revize 11. listopadu 2026: integrace, modely a přístup

Společná tabulka má 15 parametrů. Detaily sdílejí stejné hodnoty: přidané řádky Integrace, Hesla a přístupy, Trust model, Ovládání z mobilu a AI nástroje a jejich výběr. Pracovní prostředí nahrazuje Kde jsou Vaše data. Modely uvádějí konkrétní rodiny, u otevřených nástrojů více poskytovatelů. Automatická volba Promptbooku vybírá vhodný dostupný nakonfigurovaný nástroj podle úlohy a respektuje model i limity. Neslibovat podporu libovolného neexistujícího adaptéru.

Promptbook ovládá webové aplikace univerzálním prohlížečem i bez konektoru; u alternativ zachovat jejich vlastní prohlížeče, MCP, HTTP a rozšiřitelnost. Wallet ukládá chráněné přístupy lokálně a šifrovaně, mimo Git a kontext agenta při dodržení izolace. Git uchovává historii pracovních souborů, není šifrováním ani vracením externích akcí. Zero Trust popisuje E2E spojení App–engine, které relay/backend nedešifruje; nezamlčet vstupy externím modelům a službám. Vlastní běh Open Source neimplikuje bezplatnou produkční licenci ani neomezený nárok na vzdálenou Appku.

`comparisonCapabilities.ts` obsahuje lokalizované hodnoty a primární zdroje, ověřené 11. listopadu; starší cenové a základní parametry si ponechávají vlastní datum kontroly. Zdroje Promptbooku ukazují na kontrakty Rebornu v commitu `3ed6803`, v souladu se schválenou prezentací produktových schopností. Tato redakční změna sama neprokazuje audit nebo implementaci kryptografické izolace.

## Poradce ve srovnání — 11. listopadu 2026

Přehled `/cs/srovnani` a `/en/srovnani` nabízí plovoucího **Poradce s výběrem AI**. Není globálním widgetem: homepage a jednotlivé detaily jej automaticky nepřebírají. Otevření nevolá model, otázku odesílá návštěvník. Doporučení je primárně objektivní; Promptbook smí mít jen malou přednost při jinak stejné vhodnosti. Poradce přizná, pro koho pracuje, doporučí i konkurenci a neslibuje živou rešerši.

Jde o běžný Book v `/admin/agents`, vytvořený jednorázovou migrací `2026-11-1102-comparison-adviser.sql`. Úprava či vypnutí se projeví při další otázce; nasazení změny Book nepřepisuje. Administrace nabízí oddělené české a anglické konverzace. Plné podklady pro každou odpověď sestavuje server z téhož katalogu, cen, licencí, bezpečnostních hranic, zdrojů a dat kontroly jako tabulka; pro veřejnou i placenou variantu jsou společná data v `comparisonProducts.ts`.

`SiteAgentChat` a explicitní registr `lib/site-agents/registry.ts` jsou opakovatelný vzor pro další umístění. Registr přiřazuje soukromý Book a schválený kontext; prohlížeč nemůže zadat libovolného agenta ani vlastní systémový prompt. Endpoint kontroluje doménu, jazyk a origin a sdílí omezení, ukládání dotazů a deduplikaci pokusů s Messages. Nové zdroje mají vlastní historii i rozepsaný text. `FloatingAgentChat` sdílí dosavadní konverzační komponenty; obal Messages zachovává endpointy, přílohy, úvod, identitu i klíče původních rozhovorů. První poradce přijímá textové dotazy bez příloh. Chat výslovně uvádí AI identitu a možnost pozdějšího čtení provozovatelem.
