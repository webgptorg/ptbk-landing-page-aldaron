import type { z } from 'zod';
import type { generatedSchema, ProjectLanguage, ProjectPlan } from './model';

/** A reachable project homepage proves publication, not registration, ownership or a paid hosting plan. */
export function hasPublicSite(url:string|null, text?:string) {
    if (!url || !text || text.length < 45 || /access denied|just a moment|captcha|page not found|under construction|přístup odepřen|stránka nenalezena|enable javascript/i.test(text)) return false;
    const site = new URL(url);
    return site.pathname === '/' && !/(^|\.)(github\.com|gitlab\.com|bitbucket\.org|claude\.ai|chatgpt\.com)$/i.test(site.hostname);
}
const normalized=(value:string)=>value.toLowerCase().replace(/\s+/g,' ').trim();

/** A model cannot set flags directly. Discard its private quotes before serializing anything public. */
export function checkAchievements(
    plan:z.infer<typeof generatedSchema>['plan'], input:string,
    evidence:{title:string;description:string;text:string}|null, publicSite:boolean, language:ProjectLanguage,
):ProjectPlan {
    const sources=[input,evidence?.title,evidence?.description,evidence?.text].map(s=>normalized(s??''));
    const used=new Set<string>();
    const pageIndex=publicSite?plan.items.findIndex(item=>item.proof==='PUBLIC_PAGE'&&item.category==='operations'):-1;
    const quoteLimit=pageIndex===-1?2:1;
    const items=plan.items.map(({proof,...item},index)=>{
        if (index===pageIndex) {
            // This signal can only confirm the narrow outcome we actually observed.
            return language==='cs'
                ? {category:item.category,title:'Zveřejnit stránku projektu',detail:'Úvodní stránka je dostupná bez přihlášení.',done:true}
                : {category:item.category,title:'Publish the project page',detail:'The homepage is accessible without signing in.',done:true};
        }
        const quote=normalized(proof??'');
        const uncertain=/(?:^|\s)(?:not|no|never|will|plan(?:ned)?|want|soon|coming|nemáme|není|ještě|chci|chceme|plánuj\S*|chyst\S*|brzy|zatím|budeme)(?:\s|$)/;
        const verified=quote.length>=10 && quote!=='public_page' && !uncertain.test(quote)
            && !/[?@#]|https?:\/\//.test(quote) && sources.some(source=>source.includes(quote));
        if (!verified || item.category==='legal' || used.has(quote) || used.size>=quoteLimit) return item;
        used.add(quote);
        return {...item,done:true};
    });
    return {...plan,items};
}
