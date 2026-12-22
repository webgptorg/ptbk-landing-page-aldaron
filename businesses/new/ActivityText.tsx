import type { CSSProperties } from 'react';
import s from './hero-headline.module.css';

export type TextMotion = 'assemble' | 'code' | 'ledger' | 'plan' | 'transcribe' | 'scan' | 'verify';

function letterStyle(motion: TextMotion, index: number, length: number): CSSProperties {
    switch (motion) {
        case 'ledger':
            // Preserve the mechanical cadence, fitting long phrases inside the 1,320 ms entrance.
            return { '--reel-delay': `${120 + Math.round(Math.min(65, 740 / Math.max(1, length - 1)) * index)}ms` } as CSSProperties;
        case 'plan':
            return { '--pair-index': Math.floor(index / 2), '--step-offset': `${(index % 3 - 1) * .12}em` } as CSSProperties;
        case 'transcribe': {
            // A short rest every third keystroke. Hand the caret to the next glyph exactly once.
            const delay = 120 + index * 90 + Math.floor(index / 3) * 80;
            const duration = index === length - 1 ? Math.min(420, 1320 - delay) : index % 3 === 2 ? 170 : 90;
            return {
                '--transcribe-delay': `${delay}ms`,
                '--caret-duration': `${duration}ms`,
            } as CSSProperties;
        }
        default:
            return { '--letter-index': index } as CSSProperties;
    }
}

/** Shared with the original verb headline without loading the handwriting artwork. */
export function ActivityText({ word, motion, guides = true }: {
    word: string;
    motion: TextMotion;
    guides?: boolean;
}) {
    const letters = Array.from(word);
    const perLetter = motion === 'ledger' || motion === 'plan' || motion === 'verify' || motion === 'transcribe';
    return <>
        <span className={s.wordBody}>
            {perLetter ? letters.map((letter, index) => (
                <span key={index} className={s.letter} style={letterStyle(motion, index, letters.length)}>
                    <span className={s.glyph}>{letter}</span>
                </span>
            )) : word}
        </span>
        {(guides || motion === 'assemble') && (
            <span className={s.activityDetail} aria-hidden="true">
                {motion === 'verify' && <svg viewBox="0 0 16 16" focusable="false"><path d="m3 8 3.5 3.5L13 4"/></svg>}
            </span>
        )}
    </>;
}
