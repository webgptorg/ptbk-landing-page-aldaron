import 'server-only';
import { chromium } from 'playwright-core';
import serverChromium from '@sparticuz/chromium';
import sharp from 'sharp';
import { extractPublicWebPagePreview } from '@/lib/network/publicWebPagePreview';
import { extractProjectBrand, fetchResource, getProjectUrl } from './scrape';
import type { ProjectArtwork } from './model';

const policy = "default-src 'none'; script-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'; frame-src 'none'";
const viewport = {width:1120,height:700};
let binary:Promise<string>|undefined;

export function assetUrl(candidate:string|null,source:string) {
    if(!candidate || candidate.length>2048 || getProjectUrl(candidate)!==candidate)return null;
    return new URL(candidate).origin===new URL(source).origin?candidate:null;
}

async function thumbnail(bytes:Buffer) {
    const image=sharp(bytes,{limitInputPixels:10_000_000,failOn:'error'});
    const {width,height,format}=await image.metadata();
    if(!width||!height||width<240||height<120||!['png','jpeg','webp'].includes(format??''))return;
    const jpeg=await image.resize(800,500,{fit:'cover',position:'top'}).flatten({background:'white'}).jpeg({quality:86}).toBuffer();
    if(jpeg.length<=149000 && (await sharp(jpeg).stats()).entropy>0.35)return 'data:image/jpeg;base64,'+jpeg.toString('base64');
}

/** Render a static copy. Every network request is intercepted, with no browser access to the site or server environment. */
export async function renderProjectPage(url:string,html:string,load=fetchResource):Promise<ProjectArtwork> {
    const {origin,pathname}=new URL(url);
    const {icon}=extractProjectBrand(html,url);
    const artwork:ProjectArtwork={};
    const executablePath=await (binary??=serverChromium.executablePath().catch(error=>{binary=undefined;throw error;}));
    const browser=await chromium.launch({
        executablePath, headless:true, timeout:5000,
        args:['--disable-gpu','--disable-dev-shm-usage','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND'],
        env:{HOME:'/tmp',LD_LIBRARY_PATH:process.env.LD_LIBRARY_PATH??'',FONTCONFIG_PATH:process.env.FONTCONFIG_PATH??'/tmp/fonts'},
    });
    try {
        const deadline=Date.now()+5200;
        const context=await browser.newContext({viewport,javaScriptEnabled:false,serviceWorkers:'block',offline:true,reducedMotion:'reduce'});
        const page=await context.newPage();
        let initial=true, remaining=14;
        await context.route('**/*',async route=>{
            const request=route.request(), kind=request.resourceType(), resource=request.url();
            try{
                if(initial && kind==='document' && resource===url) {
                    initial=false;
                    return await route.fulfill({contentType:'text/html; charset=utf-8',headers:{
                        'Content-Security-Policy':policy,'X-DNS-Prefetch-Control':'off',
                    },body:html.replace(/<meta\b[^>]*http-equiv[^>]*>/gi,'')});
                }
                if((kind==='image'||kind==='stylesheet'||kind==='font') && remaining-- > 0 && assetUrl(resource,url)){
                    const file=await load(resource,deadline,kind,0,origin);
                    return await route.fulfill({contentType:file.contentType,body:file.bytes});
                }
            }catch{}
            await route.abort().catch(()=>{});
        });
        // Only a public landing page may become a shared screenshot. Paths may contain invitation tokens.
        if(pathname==='/'){
            await page.goto(url,{waitUntil:'load',timeout:6200});
            const visible=await page.evaluate(()=>{
                document.querySelectorAll('input,textarea,select,iframe,video,audio,object,embed,[contenteditable],a[href^="mailto:"],a[href^="tel:"]').forEach(node=>node.remove());
                const text=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
                while(text.nextNode()){
                    const node=text.currentNode;
                    if(node.parentElement?.closest('style,script'))continue;
                    node.nodeValue=(node.nodeValue??'').replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}|\+?\d[\d ().-]{7,}\d|https?:\/\/\S+|[\w-]{32,}/gi,'…');
                }
                return document.body.innerText.trim().slice(0,1000);
            });
            if(visible.length>=18 && !/captcha|just a moment|access denied|page not found|enable javascript/i.test(visible)){
                artwork.image=await thumbnail(await page.screenshot({type:'png',animations:'disabled',timeout:2200}));
            }
        }
        // Decode icons, including SVG and ICO, as isolated images. Never pass remote markup to viewers or PDF.
        const candidate=icon??origin+'/favicon.ico';
        const iconAsset=await load(candidate,Date.now()+2000,'image',0,origin).catch(()=>null);
        if(iconAsset && iconAsset.bytes.length<=150000){
            const tab=await context.newPage();
            await tab.setViewportSize({width:72,height:72});
            await tab.setContent(`<style>body{margin:0}img{width:72px;height:72px;object-fit:contain}</style><img src="data:${iconAsset.contentType};base64,${iconAsset.bytes.toString('base64')}">`,{timeout:1700});
            if(await tab.evaluate(()=>document.images[0]?.naturalWidth>0)){
                const png=await tab.screenshot({type:'png',omitBackground:true,timeout:1400});
                if(png.length<23900)artwork.logo='data:image/png;base64,'+png.toString('base64');
            }
        }
    }finally{
        await browser.close();
    }
    return artwork;
}

export async function captureProjectArtwork(url:string):Promise<ProjectArtwork> {
    if(getProjectUrl(url)!==url)return {};
    const origin=new URL(url).origin;
    const response=await fetchResource(url,Date.now()+5500,'page',0,origin);
    if(response.url!==url || response.contentType==='text/plain')return {};
    const html=response.bytes.toString('utf8');
    let failed=false;
    const artwork=await renderProjectPage(url,html).catch(error=>{
        failed=true;
        console.warn('Project snapshot unavailable',error instanceof Error?error.name:'unknown');
        return {} as ProjectArtwork;
    });
    if(!artwork.image){
        const preview=assetUrl(extractPublicWebPagePreview(html,url).previewImageUrl,url);
        if(preview) artwork.image=await fetchResource(preview,Date.now()+2500,'icon',0,origin)
            .then(file=>thumbnail(file.bytes)).catch(()=>undefined);
    }
    // A transient renderer failure must not permanently cache a missing preview.
    if(failed&&!artwork.image)throw new Error('Project snapshot unavailable');
    return artwork;
}
