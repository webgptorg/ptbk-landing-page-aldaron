/** Past appearances by the team and its co-founder. Keep repeat editions together.
 * Link to a recording, project or public report where available, never to a private calendar.
 */
export type CommunityEvent = {
    name: string;
    years: string;
    cs: string;
    en: string;
    href?: string;
    logo?: string;
};

export const hackathons: readonly CommunityEvent[] = [
    {
        name: 'GreenHack', years: '2022, 2024–2026', logo: 'greenhack',
        cs: 'Cenu Promptbooku získal tým Click za návrh vzdělávací hry. Pavol zasedl i v porotě.',
        en: 'Team Click won the Promptbook award for an educational game concept. Pavol also served on the jury.',
        href: 'https://blf.cz/evropsky-hackathon-udrzitelnosti-greenhack-2025-vyhral-odpadovy-ai-chatbot/',
    },
    {
        name: 'Rakathon', years: '2025–2026',
        cs: 'Mentor týmů, které hledají nové cesty v péči o pacienty s rakovinou.',
        en: 'Mentor to teams developing new approaches to cancer care.',
        href: 'https://www.rakathon.cz/lide',
    },
    {
        name: 'CASSINI Hackathon', years: '2024',
        cs: 'V pražské porotě hodnotil projekty devíti týmů.',
        en: 'Judged nine teams’ projects in Prague.',
        href: 'https://www.linkedin.com/posts/esa-bic-czech-republic_thank-you-for-a-successful-hackathon-and-activity-7241425842365505536-KYDa',
    },
    {
        name: '42 London Hackathon', years: '2024', logo: '42-london',
        cs: 'Mentor týmů pracujících s generativní AI v Londýně.',
        en: 'Mentored teams building with generative AI in London.',
        href: 'https://www.linkedin.com/posts/42london_42london-hackathon-generativeai-activity-7167547167446929409-83-L',
    },
    {
        name: 'LIFMAT AI Healthcare Hackathon', years: '2024',
        cs: 'Mentor a porotce projektů pro zdravotnictví.',
        en: 'Mentored teams and judged healthcare projects.',
        href: 'https://hackathon.lifmat.cz/',
    },
    {
        name: 'Nakopni Prahu', years: '2021',
        cs: 'S Collboardem získal 3. místo za mapy pro výuku. Později se vrátil jako mentor.',
        en: 'Placed third with Collboard’s classroom maps and later returned as a mentor.',
        href: 'https://www.smartprague.eu/aktuality/pet-otazek-pro-tym-collboard-na-tema-souteze-nakopniprahu',
    },
    {
        name: 'HackPrague', years: '2017–2019, 2021',
        cs: 'Čtyři ročníky, naposledy s návrhem, jak sdílet data mezi online tabulemi.',
        en: 'Four editions, most recently with a proposal for sharing data between online whiteboards.',
        href: 'https://github.com/collboard/owbi',
    },
    {
        name: 'Hackathon na vzdělávání', years: '2020–2021',
        cs: 'Spoluorganizátor dvou ročníků s plzeňským SIT Portem.',
        en: 'Co-organised two editions with SIT Port in Plzeň.',
        href: 'https://plzen-mesto.cz/o-meste/aktuality/aktuality-z-mesta/v-plzni-se-konal-hackathon-prinesl-napady-na-zlepseni-digitalniho-vzdelavani/',
    },
    {
        name: 'Robothon', years: '2021',
        cs: 'S týmem Collbothon vytvořil modul pro kreslení grafů funkcí.',
        en: 'Built a module for plotting functions with team Collbothon.',
        href: 'https://github.com/collboard/robothon',
    },
    {
        name: 'Smart Health · European HealthCare Hackathon', years: '2019, 2021',
        cs: 'Dva ročníky v IKEM. V roce 2021 vyvinul nástroj na dělení 3D modelů.',
        en: 'Two events at IKEM. In 2021, he built a tool for splitting 3D models.',
        href: 'https://github.com/hejny/model-splitter',
    },
    {
        name: 'EUvsVirus', years: '2020', logo: 'euvsvirus',
        cs: 'S týmem Collboardu představil online tabuli pro výuku na dálku.',
        en: 'Presented an online whiteboard for distance learning with the Collboard team.',
        href: 'https://devpost.com/hejny/challenges',
    },
    {
        name: 'Startup Weekend Praha', years: '2018, 2020', logo: 'startup-weekend',
        cs: 'Pavolův tým v Praze dvakrát zvítězil.',
        en: 'Part of the winning team twice in Prague.',
        href: 'https://cz.linkedin.com/in/hejny/cs',
    },
    {
        name: 'digiČEPS Hackathon', years: '2019',
        cs: 'V týmu připravil řešení pro energetiku.',
        en: 'Worked on an energy sector challenge with the yellow team.',
    },
    {
        name: 'ABB Hackathon', years: '2019',
        cs: 'Soutěžící na průmyslovém hackathonu v Brně.',
        en: 'Competed at an industrial hackathon in Brno.',
        href: 'https://www.linkedin.com/posts/hejny_hackathon-vseoprumyslu-kloboukdolu-activity-6591870867297312768-iG8C',
    },
    {
        name: 'Smart City Hackathon', years: '2019',
        cs: 'Soutěžící na hackathonu o chytrých městech.',
        en: 'Competed in a challenge focused on smart cities.',
    },
    {
        name: 'SHack Vienna', years: '2019',
        cs: 'Účast na hackathonu ve Vídni.',
        en: 'Took part in a hackathon in Vienna.',
        href: 'https://www.facebook.com/photo/?fbid=10213978868328540&set=a.10213978873728675',
    },
    {
        name: 'ČRA IoT Hackathon', years: '2019',
        cs: 'V Liberci vyvíjel mapovou aplikaci mappm.',
        en: 'Developed the mappm mapping app in Liberec.',
        href: 'https://github.com/hejny/mappm',
    },
    {
        name: 'IoTea', years: '2019',
        cs: 'Soutěžící na pražském hackathonu o internetu věcí.',
        en: 'Competed in an Internet of Things hackathon in Prague.',
    },
    {
        name: 'Space Application Hackathon', years: '2018',
        cs: 'Pracoval na projektu Cities.',
        en: 'Worked on the Cities project.',
        href: 'https://github.com/hejny/cities',
    },
    {
        name: 'Hackuj stát', years: '2018',
        cs: 'S týmem 91/7 zobrazil veřejná data na 3D mapách a ve virtuální realitě.',
        en: 'Visualised public data on 3D maps and in VR with team 91/7.',
        href: 'https://hackujstat.cz/hackathon-2018/',
    },
    {
        name: 'Kóduj pro Česko', years: '2018',
        cs: 'Třetí místo za volební kalkulačku, která funguje i bez internetu.',
        en: 'Third place for an election calculator that works offline.',
        href: 'https://www.lupa.cz/aktuality/v-hackathonu-koduj-pro-cesko-uspely-mapy-trznich-mist-ci-volebni-kalkulacka-off-line/',
    },
    {
        name: 'Startup Weekend Plzeň', years: '2018',
        cs: 'Spoluorganizátor a mentor soutěžních týmů.',
        en: 'Co-organiser and team mentor.',
        href: 'https://github.com/hejny/hejny/blob/main/old/articles/startup-weekend-pilsen-2018/startup-weekend-pilsen-2018.md',
    },
    {
        name: 'Startup Weekend Olomouc', years: '2018',
        cs: 'S týmem upravil službu na tvorbu her pro firmy.',
        en: 'Adapted a game creation service for businesses with his team.',
        href: 'https://github.com/hejny/hejny/blob/main/old/articles/startup-weekend-olomouc-2018/startup-weekend-olomouc-2018.md',
    },
    {
        name: '#AllForJan', years: '2018',
        cs: 'V Bratislavě pomáhal novinářům odhalovat dotační podvody.',
        en: 'Joined a Bratislava effort to help journalists detect subsidy fraud.',
        href: 'https://github.com/hejny/hejny/blob/main/old/articles/allforjan-hackathon/allforjan-hackathon.md',
    },
    {
        name: 'FakeHacks', years: '2018',
        cs: 'S týmem vyvinul rozšíření na analýzu sociálních bublin.',
        en: 'Built a browser extension with his team to analyse social bubbles.',
        href: 'https://github.com/hejny/hejny/blob/main/old/articles/fake-hacks/fake-hacks.md',
    },
    {
        name: 'TrainHack', years: '2017',
        cs: 'Programoval přímo ve vlaku z Prahy do Košic.',
        en: 'Coded on board a train from Prague to Košice.',
        href: 'https://github.com/hejny/hejny/blob/main/old/articles/train-hack/train-hack.md',
    },
];

export const conferences: readonly CommunityEvent[] = [
    {
        name: 'AI Horizons Prague', years: '2026',
        cs: 'Workshop From Vibe to Spec o tom, jak převést nápad do přesného zadání pro AI.',
        en: 'From Vibe to Spec, a workshop on turning an idea into a precise brief for AI.',
        href: 'https://github.com/webgptorg/slides/blob/main/slides/Workshops/2026-09-23-AI-Horizons-From-Vibe-to-Spec.md',
    },
    {
        name: 'Dny AI', years: '2023–2026',
        cs: 'V pražské knihovně tvořily děti s rodiči vlastní příběhy s pomocí AI.',
        en: 'Children and parents used AI to write their own stories at Prague’s municipal library.',
        href: '/cs/pribeh?workshop=pribeh-promptbook-knihovna-2026',
    },
    {
        name: 'Barcamp Kolín', years: '2025–2026',
        cs: 'Kdy klientům doporučujeme AI a kdy se bez ní obejdou.',
        en: 'When we recommend AI to clients and when they can do without it.',
        href: 'https://www.barcampkolin.cz/2026/prednaska/71',
    },
    {
        name: 'Barcamp Plzeň · Barcamp 2.0', years: '2019, 2024, 2026',
        cs: 'Od vývoje produktu přes generování webů až po AI ve firmách.',
        en: 'From product development and website generation to how companies use AI.',
        href: 'https://barcamp20.cz/2026/program',
    },
    {
        name: 'Moderní stack', years: '2025',
        cs: 'V Ostravě ukázal, jak vývojář vede tým AI agentů.',
        en: 'How a developer can manage a team of AI agents, presented in Ostrava.',
        href: 'https://agrp.dev/konference/moderni-stack-no-6',
    },
    {
        name: 'AI Tinkerers Prague', years: '2024',
        cs: 'Na prvním pražském setkání na ČVUT předvedl Promptbook.',
        en: 'Demonstrated Promptbook at the first Prague meetup at Czech Technical University.',
        href: 'https://prague.aitinkerers.org/talks/rsvp_0DvBfKOtYqc',
    },
    {
        name: 'OpenAlt', years: '2016–2020, 2024', logo: 'openalt',
        cs: 'Od 3D grafiky a her v prohlížeči po vývoj aplikací s jazykovými modely.',
        en: 'From 3D graphics and browser games to building apps with language models.',
        href: 'https://talks.openalt.cz/openalt-2024/speaker/TE337C/',
    },
    {
        name: 'LinuxDays', years: '2018–2019, 2024', logo: 'linuxdays',
        cs: 'Webové hry, tvorba učebnic a vývoj aplikací s AI.',
        en: 'Browser games, creating textbooks and building AI applications.',
        href: 'https://www.linuxdays.cz/2024/program/sobota/',
    },
    {
        name: 'Brno.AI × MLMU Brno', years: '2024',
        cs: 'Na meetupu v KUMSTu předvedl, co dokáže generativní AI při programování.',
        en: 'Presented ways to use generative AI in programming at KUMST.',
        href: 'https://www.brno.ai/akce/meetup-embracing-ai-in-programming',
    },
    {
        name: 'Prague Gen AI Meetup', years: '2024',
        cs: 'Praktická práce s jazykovými modely na pátém setkání komunity.',
        en: 'Practical uses of language models at the community’s fifth meetup.',
        href: 'https://www.linkedin.com/posts/martinsafranekbi_llms-should-you-focus-more-on-prompt-engineering-activity-7208708596476379138-kH6X',
    },
    {
        name: 'Inventura AI', years: '2024',
        cs: 'Jak přizpůsobit výstupy jazykového modelu konkrétnímu člověku.',
        en: 'How to tailor a language model’s output to an individual.',
        href: 'https://www.linkedin.com/posts/sentacermakova_generativeartificialintelligence-ai-prague-activity-7199683415443427328-Axue',
    },
    {
        name: 'Anifilm', years: '2024', logo: 'anifilm',
        cs: 'S Alinou Matějovou otevřel na AI Day téma AI v kreativní tvorbě.',
        en: 'Joined Alina Matějová at AI Day to discuss AI in the creative industries.',
        href: 'https://vp.eventival.com/anifilm/2024/film/1002768',
    },
    {
        name: 'Bienále animácie Bratislava', years: '2024',
        cs: 'Vystoupil na mezinárodním festivalu animované tvorby.',
        en: 'Spoke at the international animation festival in Bratislava.',
        href: 'https://www.bienaleanimaciebratislava.sk/recnici-speakers/',
    },
    {
        name: 'Učitelský summit', years: '2023–2024',
        cs: 'Praktická práce s online tabulí Collboard ve výuce.',
        en: 'Hands-on classroom teaching with the Collboard online whiteboard.',
        href: 'https://ucitelskysummit.cz/en/program/historie/US2024',
    },
    {
        name: 'DevConf.CZ', years: '2018, 2023',
        cs: 'Virtuální realita ve Firefoxu a nová rozhraní webových prohlížečů.',
        en: 'Virtual reality in Firefox and new browser APIs.',
        href: 'https://devconfcz2023.sched.com/event/1MYeB/2023s-most-interesting-browser-apis',
    },
    {
        name: 'Konference českých nadějí', years: '2020',
        cs: 'Jak vznikají učebnice matematiky.',
        en: 'How mathematics textbooks are made.',
        href: 'https://cz.linkedin.com/posts/hejny_ceskenadeje-activity-6635498669594427392-rGsI',
    },
    {
        name: 'Czech Future Tech', years: '2019',
        cs: 'Spolupořádal technologickou konferenci na plzeňském hlavním nádraží.',
        en: 'Co-organised a technology conference at Plzeň’s main railway station.',
        href: 'https://cz.linkedin.com/pulse/špičky-české-scény-se-předvedly-v-plzeňském-nádraží-na-pavol-hejný',
    },
    {
        name: 'Czech VR Fest', years: '2019',
        cs: 'Přednáška a dílna o virtuální realitě ve webovém prohlížeči.',
        en: 'Talk and workshop on virtual reality in the browser.',
        href: 'https://www.youtube.com/watch?v=nHkZMHn0PI4',
    },
    {
        name: 'Frontendisti Brno', years: '2019', logo: 'frontendisti',
        cs: 'Rozhraní prohlížečů pro vývoj webových aplikací.',
        en: 'Browser APIs for web application developers.',
        href: 'https://www.youtube.com/watch?v=0IVyn8LNUzg',
    },
    {
        name: 'WebMeetup Plzeň', years: '2019',
        cs: 'Asynchronní programování v JavaScriptu.',
        en: 'Asynchronous programming in JavaScript.',
    },
    {
        name: 'Barcamp Praha', years: '2019',
        cs: 'Jak postavit úspěšný produkt a nezaseknout se na detailech.',
        en: 'Building a successful product without getting stuck on details.',
        href: 'https://www.youtube.com/watch?v=sp0ypeX93q4',
    },
    {
        name: 'Barcamp Brno', years: '2019',
        cs: 'Přednáška Životní masochismus.',
        en: 'A talk titled Životní masochismus.',
        href: 'https://www.barcampbrno.cz/2019/prednaska/c7580ce7.html',
    },
    {
        name: 'Free Spirit II.', years: '2019',
        cs: 'Jak si programováním ušetřit práci.',
        en: 'Using programming to save time.',
        href: 'https://www.youtube.com/watch?v=syn8tj1mphI',
    },
    {
        name: 'Digisemestr', years: '2019',
        cs: 'Testování v praxi.',
        en: 'Testing in practice.',
    },
    {
        name: 'Best Practices #2', years: '2019',
        cs: 'Přednáška o čistých funkcích v Plzni.',
        en: 'A talk on pure functions in Plzeň.',
    },
    {
        name: 'STAKAN', years: '2019',
        cs: 'Přednáška o Hejného metodě výuky matematiky.',
        en: 'The Hejný method of teaching mathematics.',
        href: 'https://www.statspol.cz/STAKAN19/program.php',
    },
    {
        name: 'PLNOc', years: '2019',
        cs: 'Jak se připravují učebnice matematiky.',
        en: 'How mathematics textbooks are developed.',
    },
    {
        name: 'Pythagoras', years: '2016–2019',
        cs: 'V Hronci přednášel o hrách, webovém soukromí i technologiích ve výuce.',
        en: 'Talks in Hronec on games, online privacy and classroom technology.',
    },
    {
        name: 'MeasureCamp Bratislava', years: '2018',
        cs: 'SQL, NoSQL a grafové databáze.',
        en: 'SQL, NoSQL and graph databases.',
        href: 'https://bratislava.measurecamp.org/schedule-2018/',
    },
    {
        name: 'ITnetwork.cz', years: '2015–2016, 2018',
        cs: 'Fraktály, webové hry, 3D grafika a bezpečnost webů.',
        en: 'Fractals, browser games, 3D graphics and web security.',
        href: 'https://www.itnetwork.cz/programovani/zpravodajstvi-prednasky/3d-na-webu-prednaska',
    },
    {
        name: 'JobsDev Praha', years: '2017',
        cs: '3D grafika na webu.',
        en: '3D graphics on the web.',
    },
    {
        name: 'Barcamp Hradec Králové', years: '2017',
        cs: 'Jak vytvořit vlastní webovou hru.',
        en: 'How to build a browser game.',
        href: 'https://www.youtube.com/watch?v=WQ6fteEkfsw',
    },
    {
        name: 'Game Developers Session', years: '2016',
        cs: 'Prezentace projektu WebAppGames.',
        en: 'Presented the WebAppGames project.',
    },
];
