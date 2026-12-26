import { NextRequest, NextResponse } from 'next/server';
import { resolveProjectBudget } from '@/lib/from-project/budget';
import { getEmailLoginOrigin } from '@/lib/auth/emailLogin';
import { claimProjectArtwork, ProjectError, storeProjectArtwork } from '@/lib/from-project/database';
import { artworkSchema, projectIdSchema } from '@/lib/from-project/model';
import { captureProjectArtwork } from '@/lib/from-project/artwork';

export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=30;

const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{
    'Cache-Control':status===200?'private, max-age=86400':'no-store',
    'X-Robots-Tag':'noindex, nofollow', 'Referrer-Policy':'no-referrer',
}});

/** Loading visuals is optional. It cannot block generation or start another AI run. */
export async function GET(request:NextRequest) {
    try {
        getEmailLoginOrigin(request);
        const id=projectIdSchema.safeParse(request.nextUrl.searchParams.get('id'));
        if(!id.success)return reply({},400);
        const claim=await claimProjectArtwork(id.data, (await resolveProjectBudget(request))===null);
        if(claim.artwork)return reply(artworkSchema.parse(claim.artwork));
        if(!claim.url)return reply({},202);
        const capture=await captureProjectArtwork(claim.url);
        const artwork=artworkSchema.parse(capture.artwork);
        if (capture.cacheable) await storeProjectArtwork(id.data,artwork);
        return reply(artwork);
    }catch(error){
        if(error instanceof ProjectError)return reply({},error.status);
        console.warn('Project artwork could not be loaded');
        return reply({},503);
    }
}
