/** Keep the general promise first, then sample the different kinds of projects without replacement. */
export const projectExamples = [
    { cs: 'skvělý produkt', en: 'a great product', kind: 'product' },
    { cs: 'mobilní hru', en: 'a mobile game', kind: 'game' },
    { cs: 'chytrou aplikaci', en: 'a clever app', kind: 'app' },
    { cs: 'interní systém', en: 'an internal tool', kind: 'system' },
    { cs: 'prohlížečovou hru', en: 'a browser game', kind: 'game' },
    { cs: 'užitečný nástroj', en: 'a useful tool', kind: 'tool' },
    { cs: 'vlastní CRM', en: 'your own CRM', kind: 'system' },
    { cs: 'originální appku', en: 'a unique app', kind: 'app' },
    { cs: 'rezervační systém', en: 'a booking system', kind: 'system' },
    { cs: 'AI asistenta', en: 'an AI assistant', kind: 'assistant' },
    { cs: 'doplněk do Chromu', en: 'a Chrome extension', kind: 'extension' },
    { cs: 'interaktivní mapu', en: 'an interactive map', kind: 'map' },
    { cs: 'počítačovou hru', en: 'a PC game', kind: 'game' },
    { cs: 'šikovnou utilitu', en: 'a handy utility', kind: 'tool' },
    { cs: 'plánovač směn', en: 'a shift planner', kind: 'tool' },
    { cs: 'webovou aplikaci', en: 'a web app', kind: 'app' },
    { cs: 'vzdělávací platformu', en: 'a learning platform', kind: 'platform' },
    { cs: 'kreativní editor', en: 'a creative editor', kind: 'editor' },
    { cs: 'online službu', en: 'an online service', kind: 'service' },
    { cs: 'vlastní SaaS', en: 'your own SaaS', kind: 'service' },
] as const;

export function nextProjectExample(used: number[], random = Math.random) {
    const last = projectExamples[used[used.length - 1]];
    const pool = projectExamples.map((_, i) => i).filter(i => i !== 0 && !used.includes(i));
    if (!pool.length) return [0];
    // Reserve room between remaining examples of the same kind even near the end of the cycle.
    const counts = new Map<string, number>();
    for (const i of pool) {
        const { kind } = projectExamples[i];
        counts.set(kind, (counts.get(kind) ?? 0) + 1);
    }
    const most = Math.max(...Array.from(counts.values()));
    const choices = pool.filter(i => {
        const { kind } = projectExamples[i];
        return kind !== last.kind && (counts.get(kind)! > pool.length / 2 || most <= pool.length / 2);
    });
    return [...used, choices[Math.floor(random() * choices.length)]];
}
