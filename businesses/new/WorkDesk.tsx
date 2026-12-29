import { automationCopy } from './automationCopy';
import { scenes } from './automationHeadlines';
import type { SiteLocale } from './localization';
import { artwork } from './story-hero/artwork';
import { heroObjectMarkup } from './story-hero/heroObjects';
import { WorkDeskList } from './WorkDeskList';

// `waiting` follows the film: nothing was paid or published before a person decided.
// Each view box frames the hero's own drawing, including its floor shadow.
const DESK = [
    { kind: 'risk', waiting: true, viewBox: '20 56 240 312' },
    { kind: 'website', waiting: true, viewBox: '10 46 262 312' },
    { kind: 'accounting', waiting: false, viewBox: '30 76 240 290' },
    { kind: 'meeting', waiting: false, viewBox: '40 56 216 312' },
    { kind: 'report', waiting: false, viewBox: '4 24 290 322' },
    { kind: 'maintenance', waiting: false, viewBox: '30 54 240 314' },
] as const;

/** The hero has the same drawings in the same document, so every ID here gets its own prefix. */
const scoped = (svg: string) => svg.replace(/(\bid="|href="#|url\(#)/g, '$1desk-');
const RAYS = /<g class="rays"[\s\S]*?<\/g>/g;

function deskSprite(locale: SiteLocale, items: readonly { film: string; waiting: boolean; viewBox: string }[]) {
    const { defs, objects: drawings } = heroObjectMarkup(locale);
    const shared = artwork.slice(artwork.indexOf('<defs>'), artwork.indexOf('</defs>') + '</defs>'.length);
    const symbols = items.map(({ film, waiting, viewBox }) => {
        // The orange rays mean that a person is needed. Finished work rests without them.
        const drawing = waiting ? drawings[film] : drawings[film].replace(RAYS, '');
        return `<symbol id="object-${film}" viewBox="${viewBox}"><g stroke-linejoin="round" stroke-linecap="round" fill="none">${drawing}</g></symbol>`;
    });
    return scoped(shared + defs + symbols.join(''));
}

/** Six of the approved film examples, sorted by the one thing that matters here: does a person have to decide? */
export function WorkDesk({ locale }: { locale: SiteLocale }) {
    const copy = automationCopy[locale];
    const items = DESK.map(({ kind, waiting, viewBox }) => {
        const { film, seconds } = scenes.find(scene => scene.kind === kind)!;
        const example = copy.examples.find(item => item.kind === kind)!;
        return {
            film,
            waiting,
            viewBox,
            duration: `0:${String(seconds).padStart(2, '0')}`,
            title: example.title,
            preview: example.preview,
            result: [example.outcome, example.progress] as const,
            // Nothing is waiting in finished work, so its label must not ask the visitor for a step.
            stepLabel: 'reviewLabel' in example ? example.reviewLabel : waiting ? copy.reviewLabel : copy.control.desk.rest,
            step: example.review,
        };
    });

    return (
        <>
            <svg
                width="0"
                height="0"
                style={{ position: 'absolute' }}
                aria-hidden="true"
                focusable="false"
                dangerouslySetInnerHTML={{ __html: deskSprite(locale, items) }}
            />
            <WorkDeskList
                labels={copy.control.desk}
                items={items.map(({ viewBox: _viewBox, ...item }) => item)}
            />
        </>
    );
}
