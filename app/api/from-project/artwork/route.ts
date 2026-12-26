import { NextRequest, NextResponse } from 'next/server';
import { resolveProjectBudget } from '@/lib/from-project/budget';
import { getEmailLoginOrigin } from '@/lib/auth/emailLogin';
import { claimProjectArtwork, ProjectError, storeProjectArtwork } from '@/lib/from-project/database';
import { artworkSchema, keySchema, projectIdSchema } from '@/lib/from-project/model';
import { captureProjectArtwork } from '@/lib/from-project/artwork';

export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=30;

const reply=(body:object,status=200,cache=false)=>NextResponse.json(body,{status,headers:{
    'Cache-Control':cache?'private, max-age=86400':'no-store',
    'Vary':'x-project-key',
    'X-Robots-Tag':'noindex, nofollow', 'Referrer-Policy':'no-referrer',
}});

/** Loading visuals is optional. It cannot block generation or start another AI run. */
export async function GET(request:NextRequest) {
    try {
        getEmailLoginOrigin(request);
        const id=projectIdSchema.safeParse(request.nextUrl.searchParams.get('id'));
        if(!id.success)return reply({},400);
        const key=keySchema.safeParse(request.headers.get('x-project-key'));
        const claim=await claimProjectArtwork(id.data, (await resolveProjectBudget(request))===null, key.data);
        if(claim.artwork)return reply(artworkSchema.parse(claim.artwork),200,!key.success);
        if(!claim.url)return reply({},202);
        const capture=await captureProjectArtwork(claim.url);
        const artwork=artworkSchema.parse(capture.artwork);
        if (capture.cacheable) await storeProjectArtwork(id.data,claim.attempt,artwork);
        return reply(artwork,200,!key.success && capture.cacheable);
    }catch(error){
        if(error instanceof ProjectError)return reply({},error.status);
        console.warn('Project artwork could not be loaded');
        return reply({},503);
    }
}
