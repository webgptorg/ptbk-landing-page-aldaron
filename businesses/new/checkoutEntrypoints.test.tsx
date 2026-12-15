// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SiteLocaleProvider } from './LocaleProvider';
import { LeadCaptureProvider } from './LeadCapture';
import { BrandActions } from './BrandActions';
import { NewLandingPage } from './NewLandingPage';
import { NewSiteShell } from './NewSiteShell';
const nav=vi.hoisted(()=>({pathname:'/cs/licence'}));
vi.mock('next/navigation',()=>({usePathname:()=>nav.pathname,useSearchParams:()=>new URLSearchParams()}));
vi.mock('next/image',()=>({default:({priority:_p,...props}:Record<string,unknown>)=><img {...props}/>}));
vi.mock('./typography',()=>({promptbookHeading:{variable:'heading'},promptbookBody:{variable:'body'}}));
vi.mock('./TechnologyIncubation',()=>({TechnologyIncubation:()=>null}));
function markup(node:React.ReactNode){const root=document.createElement('div');root.innerHTML=renderToStaticMarkup(node);return root;}
describe('approved Czech trial and English contact boundaries',()=>{
 it.each([false,true])('offers no-card Business before direct purchase, independent of paid-checkout flag %s',enabled=>{
  const root=markup(<SiteLocaleProvider locale="cs"><LeadCaptureProvider><BrandActions checkoutEnabled={enabled}/></LeadCaptureProvider></SiteLocaleProvider>);
  expect(root.querySelector('a[href="/cs/pricing/zkouska"]')?.textContent).toBe('Vyzkoušet Business zdarma');
  expect(root.querySelector('a[href="/cs/pricing/objednat/business"]')?.textContent).toBe('Koupit Business rovnou');
  expect(root.querySelector('a[href="/cs/open-source"]')).not.toBeNull();
 });
 it('keeps English and partner actions in existing contact intake',()=>{
  for(const [locale,partner] of [['en',false],['cs',true],['en',true]] as const){
   const root=markup(<SiteLocaleProvider locale={locale}><LeadCaptureProvider><BrandActions partner={partner} checkoutEnabled/></LeadCaptureProvider></SiteLocaleProvider>);
   expect(root.querySelector('button')).not.toBeNull();expect(root.querySelector('a[href*="/objednat/"]')).toBeNull();expect(root.querySelector('a[href*="/zkouska"]')).toBeNull();
  }
 });
 it('keeps both Czech header actions on trial, and English headers on contacts',()=>{
  for(const locale of ['cs','en'] as const){nav.pathname='/'+locale+'/licence';const root=markup(<NewSiteShell checkoutEnabled><div/></NewSiteShell>);const header=root.querySelector('header')!;
   expect(header.querySelector('nav[aria-label="Language / Jazyk"] a[hreflang="en"]')?.getAttribute('href')).toBe('/en/licence');
   expect(header.querySelector('nav[aria-label="Language / Jazyk"] a[hreflang="cs"]')?.getAttribute('href')).toBe('/cs/licence');
   expect(header.querySelectorAll('a[href="/cs/pricing/predplatne?signin=1"]')).toHaveLength(locale==='cs'?2:0);
   expect(header.querySelectorAll('a[href="/cs/pricing/zkouska"]')).toHaveLength(locale==='cs'?2:0);
   if(locale==='en')expect(Array.from(header.querySelectorAll('button')).filter(b=>b.textContent==='I’m interested')).toHaveLength(2);
  }
 });
});

it.each(['cs','en'] as const)('keeps the complete partner landing and header on recruitment in %s',locale=>{
 nav.pathname='/'+locale+'/partnership';
 const root=markup(<NewSiteShell checkoutEnabled><NewLandingPage partnership checkoutEnabled showTestimonials={false}/></NewSiteShell>);
 expect(root.querySelector('a[href*="/objednat/"]')).toBeNull();
 expect(root.querySelector('a[href*="/zkouska"]')).toBeNull();
 expect(root.textContent).toContain(locale==='cs'?'Ceník pro vaše klienty':'Plans for your clients');
 expect(Array.from(root.querySelectorAll('button')).filter(button=>button.textContent===(locale==='cs'?'Probrat partnerství':'Discuss partnership'))).toHaveLength(2);
});
