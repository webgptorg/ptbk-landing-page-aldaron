import 'server-only';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';
import { readContactSubmissionEvidence, createContactNoticeFields } from '@/lib/contacts/contactSubmissionPolicy';
import { runDatabaseTransaction, type DatabaseTransaction } from '@/lib/database/runDatabaseTransaction';
import { generateShortcode } from '@/lib/shortener/generateShortcode';
import { FROM_PROJECT_SOURCE, projectPath, type ProjectLanguage, type ProjectPlan, type ProjectArtwork, type ProjectResult, type ProjectPreview } from './model';

export class ProjectError extends Error {
    constructor(message: string, public readonly status = 400) { super(message); }
}
export type ProjectRow = {
    id:string; contact_id:number; owner_hash:string; language:ProjectLanguage; input:string;
    stage:ProjectResult['stage']; scan_preview?:ProjectPreview|null; attempts:number; lease_until:Date|null; project_url:string|null;
    suggested_email:string|null; suggested_phone:string|null; public_plan:ProjectPlan|null; context:string|null;
    shortcode:string|null; pending_email:string|null; email_verified_at:Date|null; verified_email:string|null;
    email_send_count:number; last_email_sent_at:Date|null; access_hash:string|null;
};
export const hashProjectKey = (key:string) => createHash('sha256').update(key).digest('hex');
export const ownerMatches = (row:ProjectRow,key:string|null) => !!key && row.owner_hash === hashProjectKey(key);
const accessCookie = (id:string) => 'ptbk_from_project_' + id.replace(/-/g,'');
const accessMatches = (row:ProjectRow, request:NextRequest) => {
    const access = request.cookies.get(accessCookie(row.id))?.value;
    return !!access && !!row.access_hash && row.access_hash === hashProjectKey(access);
};
export function getProjectBudgetKey(request:Request) {
    const ip = (request.headers.get('x-vercel-forwarded-for') ?? request.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0].trim();
    return createHmac('sha256',process.env.SUPABASE_SERVICE_ROLE_KEY ?? 'development').update('from-project:' + ip).digest('hex');
}
async function takeBudget(tx:DatabaseTransaction, bucket:string, limit:number) {
    const {rows} = await tx.query<{used:number}>(`INSERT INTO public.from_project_budget (bucket,used) VALUES ($1,1)
        ON CONFLICT (bucket,day) DO UPDATE SET used=from_project_budget.used+1
        WHERE from_project_budget.used < $2 RETURNING used`,[bucket,limit]);
    if (!rows.length) throw new ProjectError('rate_limit',429);
}
async function readRow(tx:DatabaseTransaction,id:string,lock=false) {
    const {rows}=await tx.query<ProjectRow>(`SELECT * FROM public.from_project_leads WHERE id=$1${lock?' FOR UPDATE':''}`,[id]);
    return rows[0] ?? null;
}
async function requireOwner(tx:DatabaseTransaction,id:string,key:string) {
    const row=await readRow(tx,id,true);
    if (!row || !ownerMatches(row,key)) throw new ProjectError('not_found',404);
    return row;
}
/** Separate verified ownership from immutable notice evidence, and update the very same lead. */
async function syncContact(tx:DatabaseTransaction,row:ProjectRow) {
    const note = {
        projectId:row.id, stage:row.stage, input:row.input, projectUrl:row.project_url,
        suggestedEmail:row.suggested_email, suggestedPhone:row.suggested_phone,
        requestedEmail:row.pending_email, emailVerified:!!row.email_verified_at,
        emailVerifiedAt:row.email_verified_at, verifiedEmail:row.verified_email,
        plan:row.public_plan?{...row.public_plan,logo:undefined}:null, shareUrl:row.shortcode ? 'https://ptbk.io/'+row.shortcode : null,
    };
    await tx.query(`UPDATE public."Contact" SET "userNote"=$1,email=$2,phone=$3 WHERE id=$4`,[
        JSON.stringify(note), row.verified_email ?? row.pending_email ?? row.suggested_email, row.suggested_phone, row.contact_id,
    ]);
}
export async function saveProjectDraft(id:string,key:string,language:ProjectLanguage,input:string,ip:string|null) {
    return runDatabaseTransaction('save project draft',async tx => {
        await tx.query('SELECT pg_advisory_xact_lock(hashtext($1))',[id]);
        let row=await readRow(tx,id,true);
        if (!row) {
            if (ip!==null) {
                await takeBudget(tx,'new:'+ip,15);
                await takeBudget(tx,'new:global',1000);
            }
            const evidence=readContactSubmissionEvidence(createContactNoticeFields(language),FROM_PROJECT_SOURCE);
            const result=await tx.query<{id:number}>(`INSERT INTO public."Contact" ("placeName","appName","userNote","isContacted","submissionEvidence",url)
                VALUES ($1,$2,$3,false,$4,$5) RETURNING id`,[FROM_PROJECT_SOURCE,'Promptbook',JSON.stringify({projectId:id,stage:'draft',input,emailVerified:false}),JSON.stringify(evidence),'https://ptbk.io/'+language+'/from-project']);
            const inserted=await tx.query<ProjectRow>(`INSERT INTO public.from_project_leads (id,contact_id,owner_hash,language,input)
                VALUES ($1,$2,$3,$4,$5) RETURNING *`,[id,result.rows[0].id,hashProjectKey(key),language,input]);
            row=inserted.rows[0];
        } else {
            if (!ownerMatches(row,key)) throw new ProjectError('not_found',404);
            if ((row.stage==='draft'||row.stage==='failed') && row.input!==input) {
                if (ip!==null) await takeBudget(tx,'draft:'+ip,200);
                const updated=await tx.query<ProjectRow>(`UPDATE public.from_project_leads SET input=$2,updated_at=now() WHERE id=$1 RETURNING *`,[id,input]);
                row=updated.rows[0];
                await syncContact(tx,row);
            }
        }
        await tx.query("DELETE FROM public.from_project_budget WHERE day < CURRENT_DATE - 2");
        return row;
    });
}
export async function claimProjectGeneration(id:string,key:string,ip:string|null) {
    return runDatabaseTransaction('claim project generation', async tx => {
        const row=await requireOwner(tx,id,key);
        if (row.stage==='ready') return {row,claimed:false};
        if (row.stage==='generating' && row.lease_until && row.lease_until.getTime()>Date.now()) return {row,claimed:false};
        if (ip!==null) {
            if (row.attempts>=2) throw new ProjectError('rate_limit',429);
            await takeBudget(tx,'generate:'+ip,5);
            await takeBudget(tx,'generate:global',100);
        }
        const updated=await tx.query<ProjectRow>(`UPDATE public.from_project_leads SET stage='generating', scan_preview=NULL, attempts=attempts+1,
            public_artwork=NULL, artwork_started_at=NULL,
            lease_until=now()+interval '100 seconds',updated_at=now() WHERE id=$1 RETURNING *`,[id]);
        await syncContact(tx,updated.rows[0]);
        return {row:updated.rows[0],claimed:true};
    });
}
export async function recordProjectEvidence(id:string,attempt:number,url:string|null,email:string|null,phone:string|null,preview:ProjectPreview|null=null) {
    await runDatabaseTransaction('save project evidence',async tx => {
        const result=await tx.query<ProjectRow>(`UPDATE public.from_project_leads
            SET project_url=$3,suggested_email=$4,suggested_phone=$5,scan_preview=$6,updated_at=now()
            WHERE id=$1 AND attempts=$2 AND stage='generating' RETURNING *`,[id,attempt,url,email,phone,preview?JSON.stringify(preview):null]);
        if (result.rows[0]) await syncContact(tx,result.rows[0]);
    });
}
export async function finishProjectGeneration(id:string,attempt:number,plan:ProjectPlan,context:string) {
    return runDatabaseTransaction('complete project generation',async tx => {
        const row=await readRow(tx,id,true);
        if (!row || row.attempts!==attempt || row.stage!=='generating') throw new ProjectError('stale_generation',409);
        let shortcode:string|null=null;
        for (let i=0;i<5;i++) {
            const code=generateShortcode();
            const link=await tx.query<{shortcode:string}>(`INSERT INTO public."ShortcodeLink" (shortcode,url,note,"landingPage",type,"ownerEmail","isAdHoc","sourceApp")
                VALUES ($1,ARRAY[$2]::text[],'From project checklist',NULL,'CUSTOM',NULL,true,'admin-shortener')
                ON CONFLICT DO NOTHING RETURNING shortcode`,[code,'https://ptbk.io'+projectPath(row.language,id)]);
            if (link.rows[0]) { shortcode=link.rows[0].shortcode; break; }
        }
        if (!shortcode) throw new Error('Shortcode allocation failed');
        const result=await tx.query<ProjectRow>(`UPDATE public.from_project_leads SET stage='ready',public_plan=$2,context=$3,shortcode=$4,
            lease_until=NULL,updated_at=now() WHERE id=$1 RETURNING *`,[id,JSON.stringify(plan),context,shortcode]);
        await syncContact(tx,result.rows[0]);
        return result.rows[0];
    });
}
export async function failProjectGeneration(id:string,attempt:number) {
    await runDatabaseTransaction('save generation failure',async tx => {
        const result=await tx.query<ProjectRow>(`UPDATE public.from_project_leads SET stage='failed',lease_until=NULL,updated_at=now()
            WHERE id=$1 AND attempts=$2 AND stage='generating' RETURNING *`,[id,attempt]);
        if (result.rows[0]) await syncContact(tx,result.rows[0]);
    });
}
export async function readProject(id:string) {
    return runDatabaseTransaction('read project', tx => readRow(tx,id));
}
/** Only the checklist is shareable. Raw input, suggested contacts and context are never sent to a public viewer. */
export function presentProject(row:ProjectRow,key:string|null,request:NextRequest):ProjectResult {
    const owner=ownerMatches(row,key);
    const unlocked=!!row.email_verified_at && (owner || accessMatches(row,request));
    return {id:row.id,stage:row.stage,plan:row.public_plan,shareUrl:row.shortcode?'https://ptbk.io/'+row.shortcode:null,owner,unlocked,
        ...(owner?{suggestedEmail:row.suggested_email,pendingEmail:row.pending_email,preview:row.scan_preview??null}:{}),
        ...(unlocked?{context:row.context}:{}),
    };
}
export async function reserveProjectEmail(id:string,key:string,email:string,ip:string|null) {
    return runDatabaseTransaction('request project email',async tx => {
        const row=await requireOwner(tx,id,key);
        if (row.stage!=='ready' || row.email_verified_at) throw new ProjectError('not_ready',409);
        if (ip!==null) {
            if (row.email_send_count>=4 || (row.last_email_sent_at && Date.now()-row.last_email_sent_at.getTime()<60000)) throw new ProjectError('rate_limit',429);
            await takeBudget(tx,'email:'+ip,12);
            await takeBudget(tx,'email-address:'+hashProjectKey(email),3);
            await takeBudget(tx,'email:global',120);
        }
        const result=await tx.query<ProjectRow>(`UPDATE public.from_project_leads SET pending_email=$2,email_send_count=email_send_count+1,
            last_email_sent_at=now(),updated_at=now() WHERE id=$1 RETURNING *`,[id,email]);
        await syncContact(tx,result.rows[0]);
        return result.rows[0];
    });
}
export async function reserveProjectVerification(id:string,key:string,ip:string|null) {
    return runDatabaseTransaction('verify project email attempt',async tx => {
        const row=await requireOwner(tx,id,key);
        if (!row.pending_email || !row.public_plan || row.email_verified_at) throw new ProjectError('not_ready',409);
        if (ip!==null) {
            await takeBudget(tx,'verify:'+ip,30);
            await takeBudget(tx,'verify-id:'+id,10);
        }
        return row;
    });
}
/** Only invoked after provider verified mailbox ownership. A share URL never grants the download. */
export async function verifyProjectEmail(id:string,email:string,response:NextResponse) {
    const access=randomBytes(32).toString('hex');
    await runDatabaseTransaction('record verified project email',async tx => {
        const row=await readRow(tx,id,true);
        if (!row || row.stage!=='ready' || row.pending_email!==email || (row.verified_email && row.verified_email!==email)) throw new ProjectError('invalid_verification',403);
        const result=await tx.query<ProjectRow>(`UPDATE public.from_project_leads SET verified_email=$2,email_verified_at=COALESCE(email_verified_at,now()),
            access_hash=$3,updated_at=now() WHERE id=$1 RETURNING *`,[id,email,hashProjectKey(access)]);
        await syncContact(tx,result.rows[0]);
    });
    response.cookies.set(accessCookie(id),access,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:60*60*24*30});
}

/** Only the owner can start or see the preview while a checklist is being generated. */
export function claimProjectArtwork(id:string, exempt=false, key?:string) {
    return runDatabaseTransaction('claim project artwork', async tx=>{
        const {rows}=await tx.query<{
            public_artwork:ProjectArtwork|null; project_url:string|null; scanned:string|null; busy:boolean; attempts:number;
        }>(`SELECT public_artwork,project_url,scan_preview->>'url' AS scanned,attempts,
                artwork_started_at > now()-interval '60 seconds' AS busy
            FROM public.from_project_leads WHERE id=$1 AND (
                (stage='ready' AND public_plan IS NOT NULL) OR
                (stage='generating' AND owner_hash=$2 AND lease_until>now())
            ) FOR UPDATE`,[id,key ? hashProjectKey(key) : null]);
        const row=rows[0];
        if (!row) throw new ProjectError('not_found',404);
        if (row.public_artwork) return {artwork:row.public_artwork};
        if (!row.project_url || row.project_url!==row.scanned) return {artwork:{}};
        if (row.busy) return {pending:true};
        if (!exempt) await takeBudget(tx,'artwork:global',150);
        await tx.query('UPDATE public.from_project_leads SET artwork_started_at=now() WHERE id=$1',[id]);
        return {url:row.project_url,attempt:row.attempts};
    });
}

export function storeProjectArtwork(id:string,attempt:number,artwork:ProjectArtwork) {
    return runDatabaseTransaction('cache project artwork', async tx=>{
        await tx.query(`UPDATE public.from_project_leads SET public_artwork=$2
            WHERE id=$1 AND attempts=$3 AND stage IN ('generating','ready') AND public_artwork IS NULL`,
            [id,JSON.stringify(artwork),attempt]);
    });
}
