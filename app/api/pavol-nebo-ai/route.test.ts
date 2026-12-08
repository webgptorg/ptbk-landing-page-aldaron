import { createQuizAccess } from '@/businesses/pavol/quiz/session';
import { createSupabaseServiceRoleClient } from '@/lib/supabase';
import type { SupabaseClient } from '@supabase/supabase-js';
import { NextRequest } from 'next/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { POST } from './route';

vi.mock('@/lib/supabase', () => ({ createSupabaseServiceRoleClient: vi.fn() }));
const rpc = vi.fn();
const access = createQuizAccess();

beforeEach(() => {
    rpc.mockReset();
    vi.mocked(createSupabaseServiceRoleClient).mockReset();
    vi.mocked(createSupabaseServiceRoleClient).mockReturnValue({ rpc } as unknown as SupabaseClient);
});

function request(host: string, origin = `https://${host}`) {
    return new NextRequest(`https://${host}/api/pavol-nebo-ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: origin },
        body: JSON.stringify({ action: 'resume', access }),
    });
}

it('allows quiz submissions only on the personal sites and refuses foreign browser origins', async () => {
    expect((await POST(request('ptbk.io'))).status).toBe(404);
    expect((await POST(request('ai-ta-krajta.cz'))).status).toBe(404);
    expect((await POST(request('www.pavolhejny.com', 'https://pavolhejny.cz'))).status).toBe(403);
    expect(rpc).not.toHaveBeenCalled();
});

it('uses the service role, does not cache, and does not send the raw resume key to the database', async () => {
    rpc.mockResolvedValue({ data: { error: 'no_session' }, error: null });
    const response = await POST(request('www.pavolhejny.com'));
    expect(response.status).toBe(404);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(await response.json()).toEqual({ error: 'no_session' });
    expect(rpc).toHaveBeenCalledWith('pavol_quiz_turn', {
        p_action: 'resume', p_run_id: access.id, p_key_hash: expect.stringMatching(/^[a-f0-9]{64}$/), p_payload: {},
    });
    expect(rpc.mock.calls[0]![1].p_key_hash).not.toBe(access.key);
});
