'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { scenes } from './automationHeadlines';

function useSequence() {
    const [active, setActive] = useState(0);
    const select = (index: number) => setActive((index + scenes.length) % scenes.length);
    return { active, select };
}

const Sequence = createContext<ReturnType<typeof useSequence> | null>(null);

export function ExampleSequence({ children }: { children: ReactNode }) {
    const sequence = useSequence();
    return <Sequence.Provider value={sequence}>{children}</Sequence.Provider>;
}

/** The illustration can stand alone, showing the first example. */
export function useActiveExample() {
    return useContext(Sequence)?.active ?? 0;
}

export function useExampleSequence() {
    const sequence = useContext(Sequence);
    if (!sequence) throw new Error('Missing ExampleSequence');
    return sequence;
}
