export const ADMIN_ARTIFACTS_PATH = '/admin/artifacts';
export const ADMIN_ARTIFACTS_API_PATH = '/api/admin/artifacts';
export const MAX_ARTIFACT_HTML_BYTES = 512 * 1024;

export type ArtifactSummary = {
    readonly id: string;
    readonly title: string;
    readonly shortcode: string;
};
