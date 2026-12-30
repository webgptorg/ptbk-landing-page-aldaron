/** @vitest-environment jsdom */
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { DEFAULT_EVENT_DETAILS } from '@/lib/events/event';
import type { EventOccurrence } from '@/lib/events/eventOccurrence';
import { loadUpcomingPublishedEventSummaries } from '@/lib/workshops/workshopPublic';
import { loadHomepageWorkshops } from './homepageWorkshops';
import { WorkshopPreview } from './WorkshopPreview';

vi.mock('next/cache', () => ({ unstable_cache: (read: () => unknown) => read }));
vi.mock('@/lib/workshops/workshopPublic', () => ({ loadUpcomingPublishedEventSummaries: vi.fn() }));

afterEach(() => { vi.useRealTimers(); });

function workshop(day: number, communityIds: EventOccurrence['communityIds']): EventOccurrence {
    return {
        id: String(day),
        kind: 'workshop',
        slug: 'session-' + day,
        title: 'Workshop ' + day,
        startsAt: '2027-01-0' + day + 'T10:00:00Z',
        endsAt: null,
        description: 'Details only on the workshop page',
        isPublished: true,
        communityIds,
        event: DEFAULT_EVENT_DETAILS,
    };
}

it('selects three free online terms from either calendar in one read, counting a shared term once', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-03T09:00:00Z'));
    vi.mocked(loadUpcomingPublishedEventSummaries).mockResolvedValueOnce([
        workshop(1, ['promptbook']),
        { ...workshop(3, []), slug: 'no-calendar' },
        { ...workshop(3, ['promptbook']), event: { ...DEFAULT_EVENT_DETAILS, priceCzk: 1500 } },
        workshop(3, ['vyvojari']),
        workshop(4, ['vyvojari', 'promptbook']),
        workshop(5, ['promptbook']),
        workshop(6, ['vyvojari']),
    ]);
    const result = await loadHomepageWorkshops();
    expect(loadUpcomingPublishedEventSummaries).toHaveBeenCalledExactlyOnceWith('online-workshop');
    expect(result).toEqual([3, 4, 5].map(day => ({
        title: 'Workshop ' + day,
        startsAt: '2027-01-0' + day + 'T10:00:00Z',
        href: '/cs/online-workshop/participant?workshop=session-' + day,
    })));
});

it.each(['cs', 'en'] as const)('shows selectable dates in Prague time, including daylight saving, in %s', locale => {
    const workshops = ['2027-01-01T23:30:00Z', '2027-06-05T07:00:00Z'].map((startsAt, index) => ({
        title: 'Workshop ' + index, href: '/cs/online-workshop/participant?workshop=' + index, startsAt,
    }));
    const section = document.createElement('div');
    section.innerHTML = renderToStaticMarkup(<WorkshopPreview locale={locale} workshops={workshops} />);
    expect(Array.from(section.querySelectorAll('li a'), a => a.getAttribute('href'))).toEqual(workshops.map(w => w.href));
    expect(section.querySelector('time strong')?.textContent).toBe(locale === 'cs' ? '2. 1.' : '2 Jan');
    expect(Array.from(section.querySelectorAll('time span'), span => span.textContent)).toEqual(['00:30', '09:00']);
});

it('keeps the community links usable when the workshop service is unavailable', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
        vi.mocked(loadUpcomingPublishedEventSummaries).mockRejectedValueOnce(new Error('Unavailable'));
        const dates = await loadHomepageWorkshops();
        expect(dates).toEqual([]);
        const html = renderToStaticMarkup(<WorkshopPreview locale="cs" workshops={dates} />);
        expect(html).toContain('/cs/komunity/promptbook');
        expect(html).toContain('/cs/komunity/vyvojari');
        expect(html).not.toContain('<time');
    } finally {
        log.mockRestore();
    }
});
