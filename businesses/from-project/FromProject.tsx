'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Check, Copy, Download, LoaderCircle, Mail, Plus, Printer } from 'lucide-react';
import QRCode from 'react-qr-code';
import Image from 'next/image';
import { PROMPTBOOK_BRAND, PROMPTBOOK_BRAND_STYLE } from '@/lib/promptbook-brand';
import { promptbookBody, promptbookHeading } from '@/businesses/new/typography';
import { getPersonalDataConsentNote } from '@/lib/legal/personalDataConsentNotes';
import { getLegalLink } from '@/lib/legal/legalLinks';
import { CONTACT_NOTICE_VERSION } from '@/lib/contacts/contactSubmissionPolicy';
import { MAX_PROJECT_INPUT, projectPath, projectContextExport, publicResultSchema, type ProjectLanguage, type ProjectResult } from '@/lib/from-project/model';
import s from './fromProject.module.css';

const copy = {
    cs:{
        heading:'Tvořte to, co vás baví.',intro:'Zjistěte, co všechno může běžet na pozadí vašeho projektu.',
        placeholders:['https://moje-hra.cz','github.com/…','Odkaz na ChatGPT Site','Odkaz na Claude Artifact','https://moje-aplikace.lovable.app','Popište svůj projekt…'],
        input:'Odkaz nebo popis vašeho projektu',generate:'Navrhnout, co automatizovat',generating:'Zjišťujeme, co může běžet na pozadí…',
        privacy:'Sdílitelný checklist. Zadání průběžně ukládáme pro analýzu a související komunikaci. Nevkládejte tajné údaje.',
        saved:'Uloženo',saveFailed:'Zadání se zatím nepodařilo uložit.',newProject:'Nový projekt',
        share:'Sdílet',copied:'Zkopírováno',pdf:'PDF',print:'Tisk',checklist:'Co automatizovat',
        contextTitle:'Podrobný kontext pro vaše AI',contextIntro:'Plán, konkrétní prompty a postup pro Claude, Codex nebo vašeho agenta.',
        emailLabel:'Váš e-mail',emailPlaceholder:'vy@example.com',foundEmail:'Našli jsme možný kontakt. Potvrďte nebo upravte svůj e-mail.',
        send:'Poslat kontext e-mailem',sending:'Odesíláme…',code:'Ověřovací kód',verify:'Ověřit a odemknout',verifyHelp:'Otevřete odkaz z e-mailu nebo sem zadejte jednorázový kód.',
        resend:'Poslat nový kód',unlocked:'Celý kontext',copyContext:'Kopírovat kontext',createOwn:'Vytvořit vlastní plán',
        limited:'Prozatím jste dosáhli limitu. Zkuste to později.',failed:'Analýza se nepodařila. Zkuste to znovu nebo doplňte popis projektu.',
        invalidCode:'Kód je neplatný nebo vypršel.',emailFailed:'E-mail se nepodařilo odeslat. Zkuste to později.',
        unavailable:'Tuto akci se teď nepodařilo dokončit. Zkuste to znovu.',notFound:'Tento plán se nepodařilo najít.',
    },
    en:{
        heading:'Build what you love.',intro:'Find out what can run in the background of your project.',
        placeholders:['https://my-game.com','github.com/…','A ChatGPT Site link','A Claude Artifact link','https://my-app.lovable.app','Describe your project…'],
        input:'A link or description of your project',generate:'Find what to automate',generating:'Finding what can run in the background…',
        privacy:'Shareable checklist. We progressively save your input for analysis and related communication. Do not enter secrets.',
        saved:'Saved',saveFailed:'Your input could not be saved yet.',newProject:'New project',
        share:'Share',copied:'Copied',pdf:'PDF',print:'Print',checklist:'What to automate',
        contextTitle:'Detailed context for your AI',contextIntro:'Your plan, concrete prompts and next steps for Claude, Codex or your own agent.',
        emailLabel:'Your email',emailPlaceholder:'you@example.com',foundEmail:'We found a possible contact. Confirm or change it to your email.',
        send:'Email me the context',sending:'Sending…',code:'Verification code',verify:'Verify and unlock',verifyHelp:'Open the link in your email or enter the one-time code here.',
        resend:'Send a new code',unlocked:'Full context',copyContext:'Copy context',createOwn:'Create your own plan',
        limited:'You have reached the current limit. Please try again later.',failed:'Analysis failed. Try again or add a description of the project.',
        invalidCode:'The code is invalid or has expired.',emailFailed:'The email could not be sent. Please try again later.',
        unavailable:'This action could not be completed. Please try again.',notFound:'This plan could not be found.',
    },
} as const;
type Identity={id:string;key:string};
const STORAGE='ptbk-from-project';
const createIdentity=():Identity=>({id:crypto.randomUUID(),key:Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')});
function readIdentity(id?:string) {
    try {
        const value=JSON.parse(sessionStorage.getItem(id?STORAGE+':'+id:STORAGE)||'null') as (Identity&{input?:string})|null;
        return value;
    } catch { return null; }
}
function remember(identity:Identity,input:string) {
    try {const value=JSON.stringify({...identity,input});sessionStorage.setItem(STORAGE,value);sessionStorage.setItem(STORAGE+':'+identity.id,value);} catch {}
}
async function post(body:object) {
    const response=await fetch('/api/from-project',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(body)});
    const data=await response.json();
    if (!response.ok) throw new Error(data.error||'unavailable');
    return data;
}
async function getResult(id:string,key?:string) {
    const response=await fetch('/api/from-project?id='+encodeURIComponent(id),{cache:'no-store',headers:key?{'x-project-key':key}:{}});
    if (!response.ok) throw new Error(response.status===404?'not_found':'unavailable');
    return publicResultSchema.parse(await response.json());
}
function download(blob:Blob,name:string) {
    const url=URL.createObjectURL(blob), a=document.createElement('a');
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
}

export function FromProject({language}:{language:ProjectLanguage}) {
    const t=copy[language], cs=language==='cs';
    const [input,setInput]=useState('');
    const [identity,setIdentity]=useState<Identity|null>(null);
    const [result,setResult]=useState<ProjectResult|null>(null);
    const [initializing,setInitializing]=useState(true);
    const [busy,setBusy]=useState(false);
    const [saving,setSaving]=useState(false);
    const [saved,setSaved]=useState(false);
    const [saveError,setSaveError]=useState(false);
    const [placeholder,setPlaceholder]=useState(0);
    const [error,setError]=useState('');
    const [email,setEmail]=useState('');
    const [code,setCode]=useState('');
    const [sent,setSent]=useState(false);
    const [mailBusy,setMailBusy]=useState(false);
    const [pdfBusy,setPdfBusy]=useState(false);
    const [checked,setChecked]=useState<boolean[]>([]);
    const [copied,setCopied]=useState(false);
    const textarea=useRef<HTMLTextAreaElement>(null);
    const queue=useRef<Promise<unknown>>(Promise.resolve());
    const draftTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
    const alive=useRef(true);
    const applyResult=(value:ProjectResult)=>{
        setResult(value);
        if(value.plan){setChecked(value.plan.items.map(()=>false));setEmail(value.pendingEmail??value.suggestedEmail??'');}
    };
    useEffect(()=>{
        alive.current=true;
        const id=new URLSearchParams(location.search).get('id');
        const local=readIdentity(id??undefined);
        if(local){setIdentity({id:local.id,key:local.key});setInput(local.input??'');}
        if(id){
            getResult(id,local?.key).then(value=>{if(alive.current)applyResult(value);})
                .catch(e=>{if(alive.current)setError(e.message);}).finally(()=>{if(alive.current)setInitializing(false);});
        } else setInitializing(false);
        return ()=>{alive.current=false;};
    },[]);
    useEffect(()=>{
        if(input||typeof window==='undefined'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
        const timer=setInterval(()=>setPlaceholder(i=>(i+1)%t.placeholders.length),3000);
        return()=>clearInterval(timer);
    },[input,t.placeholders.length]);
    useEffect(()=>{
        const field=textarea.current;if(!field)return;
        field.style.height='auto';
        field.style.height=Math.max(84,Math.min(field.scrollHeight,420))+'px';
    },[input,initializing]);
    useEffect(()=>{
        if(initializing||!identity||!input.trim()||busy||result?.plan||result?.stage==='generating')return;
        setSaved(false);setSaveError(false);
        draftTimer.current=setTimeout(()=>{
            setSaving(true);
            queue.current=queue.current.catch(()=>{}).then(()=>post({action:'draft',...identity,input,language,noticeVersion:CONTACT_NOTICE_VERSION}))
                .then(()=>{setSaved(true);setSaveError(false);}).catch(()=>setSaveError(true)).finally(()=>setSaving(false));
        },1300);
        return()=>{if(draftTimer.current)clearTimeout(draftTimer.current);};
    },[identity,input,busy,initializing,language,result?.plan,result?.stage]);
    useEffect(()=>{
        if(!identity||!input.trim()||busy||result?.plan||result?.stage==='generating'||saved)return;
        // Best effort when the visitor leaves before the debounce completes; the server writes the same draft ID.
        const flush=()=>{void fetch('/api/from-project',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},
            body:JSON.stringify({action:'draft',...identity,input,language,noticeVersion:CONTACT_NOTICE_VERSION})}).catch(()=>{});};
        window.addEventListener('pagehide',flush);
        return()=>window.removeEventListener('pagehide',flush);
    },[identity,input,busy,result?.plan,result?.stage,saved,language]);
    useEffect(()=>{
        // A refresh or duplicate generation request resumes the existing lease instead of buying another model run.
        if(result?.stage!=='generating'||busy||!identity)return;
        const started=Date.now();
        const timer=setInterval(()=>{
            getResult(identity.id,identity.key).then(value=>{
                if(value.stage!=='generating') {applyResult(value);if(value.stage==='failed')setError('generation_failed');}
                else if(Date.now()-started>105000){setResult(null);setError('generation_failed');}
            }).catch(()=>{});
        },2400);
        return()=>clearInterval(timer);
    },[result?.stage,busy,identity]);
    const edit=(value:string)=>{
        const local=identity??createIdentity();
        if(!identity)setIdentity(local);
        setInput(value);remember(local,value);setError('');
    };
    const generate=async(event:FormEvent)=>{
        event.preventDefault();if(!input.trim()||busy)return;
        const local=identity??createIdentity();
        setIdentity(local);remember(local,input);if(draftTimer.current)clearTimeout(draftTimer.current);
        setBusy(true);setError('');
        history.replaceState(null,'',projectPath(language,local.id));
        try {
            await queue.current.catch(()=>{});
            const data=await post({action:'generate',...local,input,language,noticeVersion:CONTACT_NOTICE_VERSION});
            applyResult(publicResultSchema.parse(data));
        }catch(e){setError(e instanceof Error?e.message:'unavailable');}
        finally{setBusy(false);}
    };
    const send=async(event:FormEvent)=>{
        event.preventDefault();if(!identity||mailBusy||!email.trim())return;
        setMailBusy(true);setError('');
        try {await post({action:'send',...identity,email});setSent(true);}
        catch(e){setError(e instanceof Error?e.message:'email_failed');}
        finally{setMailBusy(false);}
    };
    const verify=async(event:FormEvent)=>{
        event.preventDefault();if(!identity||mailBusy)return;
        setMailBusy(true);setError('');
        try {await post({action:'verify',...identity,code});applyResult(await getResult(identity.id,identity.key));}
        catch(e){setError(e instanceof Error?e.message:'invalid_code');}
        finally{setMailBusy(false);}
    };
    const reset=()=>{
        try{sessionStorage.removeItem(STORAGE);}catch{}
        window.location.assign('/'+language+'/from-project');
    };
    const exportPdf=async()=>{
        if(!result?.plan||!result.shareUrl)return;
        setPdfBusy(true);setError('');
        try{
            const {renderBrowserPdf}=await import('@/lib/exports/browserPdf');
            const plan=result.plan;
            const blob=await renderBrowserPdf({
                pageSize:'A4',pageMargins:[40,40,40,40],
                defaultStyle:{font:'Inter',fontSize:11,lineHeight:1.25,color:'#1B2739'},
                info:{title:plan.title,author:'Promptbook'},
                content:[
                    {image:'promptbook-logo',width:125,margin:[0,0,0,22]},
                    {text:plan.title,font:'Outfit',fontSize:23,bold:true,margin:[0,0,0,8]},
                    {text:plan.summary,margin:[0,0,0,18],color:'#687383'},
                    ...plan.items.map((item,i)=>({unbreakable:true,columns:[
                        {text:checked[i]?'✓':'□',width:20,color:'#17386C'},
                        {stack:[{text:item.title,bold:true},{text:item.detail,color:'#394e6d'}],width:'*'},
                    ],margin:[0,0,0,12] as [number,number,number,number]})),
                    {columns:[{qr:result.shareUrl,fit:64,width:70},{stack:[{text:'Promptbook',bold:true},{text:result.shareUrl,link:result.shareUrl,color:'#17386C'}],margin:[10,9,0,0]}],margin:[0,16,0,0]},
                ],
            });
            download(blob,'promptbook-checklist.pdf');
        }catch{setError('unavailable');}finally{setPdfBusy(false);}
    };
    const exportContext=(format:'book'|'md')=>{
        if(!result?.unlocked||!result.context||!result.plan||!result.shareUrl)return;
        const content=projectContextExport(result.plan,result.context,result.shareUrl,format,language);
        download(new Blob([content],{type:format==='md'?'text/markdown;charset=utf-8':'text/plain;charset=utf-8'}),'promptbook-project.'+format);
    };
    const copyText=async(text:string)=>{
        try{await navigator.clipboard.writeText(text);setCopied(true);setTimeout(()=>setCopied(false),1800);}
        catch{setError('unavailable');}
    };
    const errorText=error==='rate_limit'?t.limited:error==='generation_failed'?t.failed:error==='invalid_code'?t.invalidCode:
        error==='email_failed'?t.emailFailed:error==='not_found'?t.notFound:t.unavailable;
    const plan=result?.plan;
    const pending=busy||result?.stage==='generating';
    const note=getPersonalDataConsentNote(language,'informal');
    const alternate=cs?'en':'cs';
    const [logoWidth,logoHeight]=PROMPTBOOK_BRAND.logo.lockupSize;
    return <div className={`${s.page} ${promptbookHeading.variable} ${promptbookBody.variable}`} style={PROMPTBOOK_BRAND_STYLE} lang={language}>
        <header className={s.header}>
            <a href={'/'+language}><Image src={PROMPTBOOK_BRAND.assets.lockupLight} width={logoWidth} height={logoHeight} alt="Promptbook" priority/></a>
            <nav>{plan&&<button type="button" className={s.link} onClick={reset}><Plus size={16}/>{t.newProject}</button>}
                <a href={'/'+alternate+'/from-project'+(result?'?id='+result.id:'')} hrefLang={alternate}>{cs?'EN':'CZ'}</a></nav>
        </header>
        <main className={s.main}>
            {initializing?<div className={s.loading}><LoaderCircle className={s.spin} size={28}/></div>:
            !plan?<section className={s.hero}>
                <h1>{t.heading}</h1><p>{t.intro}</p>
                <form onSubmit={generate} className={s.form}>
                    <textarea ref={textarea} aria-label={t.input} placeholder={t.placeholders[placeholder%t.placeholders.length]} value={input} onChange={e=>edit(e.target.value)}
                        maxLength={MAX_PROJECT_INPUT} disabled={pending} className={(input.length>90||input.includes('\n'))?s.longInput:input.length>45?s.mediumInput:s.largeInput}
                        rows={1} required autoFocus={!pending}/>
                    <div className={s.formActions}>
                        <span className={s.saveStatus} role="status">{saving?'…':saveError?t.saveFailed:saved?t.saved:''}</span>
                        <button className={s.primary} type="submit" disabled={!input.trim()||pending}>
                            {pending?<LoaderCircle className={s.spin} size={20}/>:<ArrowRight size={20}/>}
                            {pending?t.generating:t.generate}
                        </button>
                    </div>
                </form>
                <p className={s.privacy}>{t.privacy} {note.prefix}<a href={getLegalLink('privacyPolicy',language).href}>{note.privacyPolicyLinkText}</a>.</p>
                {pending&&<p className={s.progress} role="status">{t.generating}</p>}
            </section>:
            <>
                <section className={s.plan} aria-labelledby="plan-title">
                    <div className={s.planHeader}><div><p className={s.eyebrow}>{t.checklist}</p><h1 id="plan-title">{plan.title}</h1><p className={s.summary}>{plan.summary}</p></div></div>
                    <ul className={s.checklist}>{plan.items.map((item,i)=><li key={i}>
                        <label className={checked[i]?s.done:''}><input type="checkbox" checked={!!checked[i]} onChange={e=>setChecked(prev=>prev.map((value,j)=>j===i?e.target.checked:value))}/>
                            <span><strong>{item.title}</strong><span>{item.detail}</span></span></label>
                    </li>)}</ul>
                    {result?.shareUrl&&<div className={s.share}>
                        <QRCode value={result.shareUrl} size={68} aria-label="QR" />
                        <div className={s.shareLink}><a href={result.shareUrl}>{result.shareUrl.replace('https://','')}</a>
                            <button type="button" className={s.link} onClick={()=>copyText(result.shareUrl!)}><Copy size={15}/>{copied?t.copied:t.share}</button></div>
                        <div className={s.tools}><button type="button" onClick={()=>void exportPdf()} disabled={pdfBusy}>{pdfBusy?<LoaderCircle className={s.spin} size={16}/>:<Download size={16}/>} {t.pdf}</button>
                            <button type="button" onClick={()=>window.print()}><Printer size={16}/>{t.print}</button></div>
                    </div>}
                </section>
                <section className={s.unlock}>
                    <h2>{result?.unlocked?t.unlocked:t.contextTitle}</h2>
                    <p>{t.contextIntro}</p>
                    {result?.unlocked?<div className={s.downloads}>
                        <button className={s.primary} onClick={()=>exportContext('book')}><Download size={18}/>.book</button>
                        <button className={s.secondary} onClick={()=>exportContext('md')}><Download size={18}/>.md</button>
                        <button className={s.secondary} onClick={()=>result?.context&&result.shareUrl&&void copyText(projectContextExport(plan,result.context,result.shareUrl,'md',language))}><Copy size={18}/>{copied?t.copied:t.copyContext}</button>
                    </div>:result?.owner&&identity?
                    <><form className={s.emailForm} onSubmit={send}>
                        <label className={s.fieldLabel}>{t.emailLabel}<input type="email" placeholder={t.emailPlaceholder} value={email} required maxLength={254} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label>
                        {result.suggestedEmail&&!sent&&<p className={s.hint}>{t.foundEmail}</p>}
                        <button type="submit" className={s.primary} disabled={mailBusy}>{mailBusy?<LoaderCircle className={s.spin} size={18}/>:<Mail size={18}/>} {sent?t.resend:t.send}</button>
                    </form>
                    {(sent||result.pendingEmail)&&<form onSubmit={verify} className={s.codeForm}>
                        <p>{t.verifyHelp}</p><label className={s.fieldLabel}>{t.code}<input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,10))} required minLength={6} maxLength={10}/></label>
                        <button className={s.secondary} disabled={mailBusy||code.length<6}><Check size={17}/>{t.verify}</button>
                    </form>}
                    <p className={s.privacy}>{note.prefix}<a href={getLegalLink('privacyPolicy',language).href}>{note.privacyPolicyLinkText}</a>.</p>
                    </>:<button className={s.primary} onClick={reset}>{t.createOwn}<ArrowRight size={18}/></button>}
                </section>
            </>}
            {error&&<p className={s.error} role="alert">{errorText}</p>}
        </main>
    </div>;
}
