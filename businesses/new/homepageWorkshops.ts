import 'server-only';
import { unstable_cache } from 'next/cache';
import { COMMUNITY_IDS } from '@/businesses/community/config';
import { ONLINE_WORKSHOP_EVENT_TYPE } from '@/businesses/online-workshop/config';
import { createPublicEventLinkOrNull } from '@/lib/events/eventLinks';
import { getWorkshopCommunityIds } from '@/lib/workshops/workshopCommunityAssignments';
import { getWorkshopPhase, isWorkshopPhaseUpcoming } from '@/lib/workshops/workshopPhase';
import { loadUpcomingPublishedEventSummaries } from '@/lib/workshops/workshopPublic';

export type HomepageWorkshop = {
    readonly title: string;
    readonly startsAt: string;
    readonly href: string;
};

/** One chronological query returns each term once, even when both calendars list it. */
const getCalendarDates = unstable_cache(async () => {
    const occurrences = await loadUpcomingPublishedEventSummaries(ONLINE_WORKSHOP_EVENT_TYPE);
    return occurrences.flatMap(occurrence => {
        const communities = getWorkshopCommunityIds(occurrence.communityIds);
        if (!COMMUNITY_IDS.some(id => communities.includes(id))) return [];
        if (occurrence.event.priceCzk !== 0 || occurrence.event.locationKind !== 'online') return [];
        const href = createPublicEventLinkOrNull(occurrence);
        const { title, startsAt, endsAt } = occurrence;
        return href ? [{ title, startsAt, endsAt, href }] : [];
    });
}, ['homepage-community-workshops'], { revalidate: 300 });

export async function loadHomepageWorkshops(): Promise<HomepageWorkshop[]> {
    try {
        const dates = await getCalendarDates();
        // An event may have started since the last calendar read.
        const now = Date.now();
        return dates.filter(date => isWorkshopPhaseUpcoming(getWorkshopPhase(date, now)))
            .slice(0, 3)
            .map(({ title, startsAt, href }) => ({ title, startsAt, href }));
    } catch (error) {
        console.error('Could not load upcoming homepage workshops', error);
        return [];
    }
}
