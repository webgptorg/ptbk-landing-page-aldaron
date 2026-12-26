import { describe, expect, it } from 'vitest';
import { nextProjectExample, projectExamples } from './projectExamples';

describe('From project headline', () => {
    it('always starts with the general phrase in both languages', () => {
        expect(projectExamples[0]).toMatchObject({cs: 'skvělý produkt', en: 'a great product'});
        for (const language of ['cs', 'en'] as const) {
            expect(new Set(projectExamples.map(row => row[language])).size).toBe(20);
        }
    });
    it('uses the entire pool without repeating adjacent types and returns to the general phrase', () => {
        for (const sample of [0, 0.1, 0.3, 0.5, 0.7, 0.99]) {
            let used = [0];
            for (let i=1; i<20; i++) {
                used = nextProjectExample(used, () => sample);
                expect(projectExamples[used[i]].kind).not.toEqual(projectExamples[used[i-1]].kind);
            }
            expect(new Set(used).size).toBe(20);
            expect(nextProjectExample(used)).toEqual([0]);
        }
    });
});
