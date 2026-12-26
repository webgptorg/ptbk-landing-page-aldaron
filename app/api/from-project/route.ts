import { after, NextRequest, NextResponse } from 'next/server';
import { resolveProjectBudget } from '@/lib/from-project/budget';
import { z } from 'zod';
import { getCrossSiteResponseOrNull } from '@/lib/api/getCrossSiteResponseOrNull';
import { CONTACT_NOTICE_VERSION } from '@/lib/contacts/contactSubmissionPolicy';
import { createEmailLoginRedirect, getEmailLoginOrigin } from '@/lib/auth/emailLogin';
import { createCommunityEmailVerificationClient } from '@/lib/community-membership/communityMembershipIdentity';
import { isEmailAddressValid } from '@/lib/isEmailAddressValid';
import { projectIdSchema, keySchema, languageSchema, inputSchema, projectPath } from '@/lib/from-project/model';
import { ProjectError, saveProjectDraft, claimProjectGeneration, finishProjectGeneration,
    failProjectGeneration, readProject, presentProject, reserveProjectEmail, reserveProjectVerification, verifyProjectEmail } from '@/lib/from-project/database';
import { generateProject } from '@/lib/from-project/generate';

export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=75;
const HEADERS={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer'};
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:HEADERS});
const base={id:projectIdSchema,key:keySchema};
const form={...base,language:languageSchema,input:inputSchema,noticeVersion:z.literal(CONTACT_NOTICE_VERSION)};
const schema=z.discriminatedUnion('action',[
    z.object({...form,action:z.literal('draft')}).strict(),
    z.object({...form,action:z.literal('generate')}).strict(),
    z.object({...base,action:z.literal('send'),email:z.string().trim().toLowerCase().max(254).refine(isEmailAddressValid)}).strict(),
    z.object({...base,action:z.literal('verify'),code:z.string().trim().regex(/^\d{6,10}$/)}).strict(),
]);
function errorResponse(error:unknown) {
    if (error instanceof ProjectError) return reply({error:error.message},error.status);
    // Never log submitted project content, mailbox addresses or model responses.
    console.warn('From project request failed');
    return reply({error:'unavailable'},503);
}
async function boundedBody(request:Request) {
    const reader=request.body?.getReader();
    if (!reader) throw new ProjectError('invalid');
    const chunks:Uint8Array[]=[]; let bytes=0;
    while (true) {
        const part=await reader.read();
        if (part.done) break;
        bytes+=part.value.byteLength;
        if (bytes>60000) { await reader.cancel(); throw new ProjectError('too_large',413); }
        chunks.push(part.value);
    }
    try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown; }
    catch { throw new ProjectError('invalid'); }
}
export async function GET(request:NextRequest) {
    try {
        getEmailLoginOrigin(request);
        const id=projectIdSchema.safeParse(request.nextUrl.searchParams.get('id'));
        if (!id.success) return reply({error:'invalid'},400);
        const key=keySchema.safeParse(request.headers.get('x-project-key'));
        const row=await readProject(id.data);
        if (!row) return reply({error:'not_found'},404);
        const result=presentProject(row,key.success?key.data:null,request);
        if (!result.owner && !result.plan) return reply({error:'not_found'},404);
        return reply(result);
    } catch (error) { return errorResponse(error); }
}
export async function POST(request:NextRequest) {
    if (getCrossSiteResponseOrNull(request)) return reply({error:'forbidden'},403);
    try {
        const origin=getEmailLoginOrigin(request);
        if (request.headers.get('origin')!==origin) return reply({error:'forbidden'},403);
        const parsed=schema.safeParse(await boundedBody(request));
        if (!parsed.success) return reply({error:'invalid'},400);
        const body=parsed.data;
        const ip=await resolveProjectBudget(request);
        if (body.action==='draft'||body.action==='generate') {
            const saved=await saveProjectDraft(body.id,body.key,body.language,body.input,ip);
            if (body.action==='draft') return reply({saved:true});
            const claim=await claimProjectGeneration(saved.id,body.key,ip);
            // A mobile connection need only stay open until the lease is acquired.
            // The same owner-only status read serves both this tab and a reload.
            if (claim.claimed) {
                const {id,attempts,input,language}=claim.row;
                after(async () => {
                    try {
                        const generated=await generateProject(id,attempts,input,language);
                        await finishProjectGeneration(id,attempts,generated.plan,generated.context);
                    } catch {
                        await failProjectGeneration(id,attempts).catch(()=>console.warn('Could not save project generation failure'));
                    }
                });
            }
            return reply(presentProject(claim.row,body.key,request),claim.row.stage==='ready'?200:202);
        }
        const auth=createCommunityEmailVerificationClient()?.auth;
        if (!auth) return reply({error:'unavailable'},503);
        if (body.action==='send') {
            const row=await reserveProjectEmail(body.id,body.key,body.email,ip);
            const returnTo=projectPath(row.language,row.id);
            const {error}=await auth.signInWithOtp({email:body.email,options:{
                shouldCreateUser:true,emailRedirectTo:createEmailLoginRedirect(request,'from-project',returnTo,returnTo).href,
            }});
            if (error) return reply({error:error.status===429?'rate_limit':'email_failed'},error.status===429?429:503);
            return reply({sent:true});
        }
        const row=await reserveProjectVerification(body.id,body.key,ip);
        const {data,error}=await auth.verifyOtp({email:row.pending_email!, token:body.code,type:'email'});
        const email=data.user?.email?.trim().toLowerCase();
        if (error||!email||email!==row.pending_email||!data.user?.email_confirmed_at) return reply({error:'invalid_code'},403);
        const response=reply({verified:true});
        await verifyProjectEmail(row.id,email,response);
        return response;
    } catch(error) { return errorResponse(error); }
}
