import { generateShortcode } from '@/lib/shortener/generateShortcode';
import { createSupabaseServiceRoleClient } from '@/lib/supabase';
import { reportSupabaseError } from '@/lib/supabase/reportSupabaseError';
import type { ArtifactSummary } from './artifact';

type ArtifactRow = {
    readonly id: string;
    readonly title: string;
    readonly link: { readonly shortcode: string };
};

export async function listArtifacts(): Promise<readonly ArtifactSummary[] | null> {
    const database = createSupabaseServiceRoleClient();
    if (!database) return null;

    const { data, error } = await database
        .from('website_artifacts')
        .select('id, title, link:ShortcodeLink!inner(shortcode)')
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(100)
        .returns<ArtifactRow[]>();
    if (error) {
        reportSupabaseError('loading website artifacts', error);
        return null;
    }
    return data.map(({ id, title, link }) => ({ id, title, shortcode: link.shortcode }));
}

export async function createArtifact(input: {
    readonly id: string;
    readonly title: string;
    readonly html: string;
}): Promise<ArtifactSummary | 'conflict' | 'unavailable'> {
    const database = createSupabaseServiceRoleClient();
    if (!database) return 'unavailable';

    for (let attempt = 0; attempt < 5; attempt++) {
        const { data, error } = await database.rpc('create_website_artifact', {
            target_id: input.id,
            target_title: input.title,
            target_html: input.html,
            target_shortcode: generateShortcode(),
        }).single<{ artifact_id: string; artifact_title: string; artifact_shortcode: string }>();
        if (error === null && data) {
            return { id: data.artifact_id, title: data.artifact_title, shortcode: data.artifact_shortcode };
        }
        // A collision rolls back both inserts. A retry of the same request ID returns its existing link.
        if (error?.code === '23505') continue;
        if (error?.code === '22023') return 'conflict';
        if (error) reportSupabaseError('creating a website artifact', error);
        return 'unavailable';
    }
    return 'unavailable';
}

export async function loadArtifactHtml(id: string): Promise<string | null | undefined> {
    const database = createSupabaseServiceRoleClient();
    if (!database) return undefined;

    const { data, error } = await database
        .from('website_artifacts')
        .select('html')
        .eq('id', id)
        .maybeSingle<{ html: string }>();
    if (error) {
        reportSupabaseError('loading a website artifact', error);
        return undefined;
    }
    return data?.html ?? null;
}
