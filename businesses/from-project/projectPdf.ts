import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { renderBrowserPdf } from '@/lib/exports/browserPdf';
import { checklistCopy, groupChecklist, type ProjectArtwork, type ProjectLanguage, type ProjectPlan } from '@/lib/from-project/model';
import { PROMPTBOOK_BRAND } from '@/lib/promptbook-brand';
import { WORKSHOP_PDF_FONT_PATH } from '@/lib/workshops/workshopPdfBrand';
import { BOX, INK, tickPath } from './checklistMark';

const left=38, right=557, textX=192, blue='#17386C', ink='#18283F', muted='#465A73', rule='#D8E2EC';
const number=(n:number)=>String(n).padStart(2,'0');
type Face='regular'|'bold'|'display';
const faces={regular:'Inter-Regular.ttf',bold:'Inter-Bold.ttf',display:'Outfit-Bold.ttf'};
let metrics:Promise<CanvasRenderingContext2D>|undefined;

async function loadMetrics() {
    await Promise.all(Object.entries(faces).map(async ([name,file])=>{
        const font=new FontFace('Report-'+name,`url("${WORKSHOP_PDF_FONT_PATH}${file}")`);
        document.fonts.add(await font.load());
    }));
    return document.createElement('canvas').getContext('2d')!;
}

/** Reuse the shortener's actual branded renderer, including when export is clicked immediately. */
async function readQr(container:HTMLElement|null) {
    for(let i=0;i<40;i++){
        const canvas=container?.querySelector('canvas');
        if(canvas && canvas.width && canvas.getContext('2d')?.getImageData(0,0,1,1).data[3]){
            // The component composites its local logo just after painting the QR matrix.
            await new Promise(resolve=>setTimeout(resolve,150));
            return canvas.toDataURL('image/png');
        }
        await new Promise(resolve=>setTimeout(resolve,100));
    }
    throw new Error('QR unavailable');
}

function mark(index:number,done:boolean):string {
    const box=`<rect x="${BOX.x}" y="${BOX.y}" width="${BOX.size}" height="${BOX.size}" rx="${BOX.radius}" fill="none" stroke="${BOX.stroke}" stroke-width="1.5"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="27" viewBox="0 0 28 27">${box}${done?`<path fill="${INK}" d="${tickPath(index)}"/>`:''}</svg>`;
}

type Row={category:number; height:number; categoryHeight:number};
/** Minimize page count, then avoid splitting sections and leaving a nearly empty last sheet. */
export function paginate(rows:Row[],firstTop:number,nextTop:number,compact=false) {
    const padding=compact?8:13, between=compact?7:11;
    const best=Array.from({length:rows.length+1},()=>({end:rows.length,score:Infinity,space:0}));
    best[rows.length].score=0;
    for(let i=rows.length-1;i>=0;i--){
        let height=0, section=0;
        for(let j=i;j<rows.length;j++){
            const start=j===i||rows[j].category!==rows[j-1].category;
            if(start)section=0;
            const size=rows[j].height+(start?0:between);
            height+=size+(start?2*padding:0);
            section+=size;
            const end=j+1, last=end===rows.length;
            const bottom=last?706:777, capacity=bottom-(i===0?firstTop:nextTop);
            const reserve=Math.max(0,rows[j].categoryHeight-section);
            const space=capacity-height-reserve;
            if(last||rows[end].category!==rows[j].category)height+=reserve;
            if(space<0)break;
            const split=!last && rows[j].category===rows[end].category;
            const score=100+best[end].score+(split?2:0)+(space/capacity)**2;
            if(score<best[i].score)best[i]={score,end,space};
        }
    }
    const pages=[];
    for(let start=0;start<rows.length;){
        const {end,space,score}=best[start];
        if(!Number.isFinite(score))throw new Error('Checklist cannot fit');
        const sections=new Set(rows.slice(start,end).map(row=>row.category)).size;
        const gap=Math.min(12,space/(end-start));
        const extra=Math.min(19,(space-gap*(end-start))/(2*sections));
        pages.push({start,end,gap,padding:padding+extra,between});
        start=end;
    }
    return pages;
}

export async function renderProjectPdf(plan:ProjectPlan,language:ProjectLanguage,shareUrl:string,art:ProjectArtwork,container:HTMLElement|null) {
    const [ctx,logo,qr]=await Promise.all([
        metrics??=loadMetrics().catch(error=>{metrics=undefined;throw error;}),
        fetch(PROMPTBOOK_BRAND.assets.lockupLight).then(response=>{if(!response.ok)throw new Error('No wordmark');return response.text();}),
        readQr(container),
    ]);
    const t=checklistCopy[language], icon=art.logo??plan.logo;
    const blocks:Content[]=[];
    const line=(y:number,x=left,end=right,color=rule,width=.65)=>blocks.push({
        canvas:[{type:'line',x1:0,y1:0,x2:end-x,y2:0,lineColor:color,lineWidth:width}],absolutePosition:{x,y},
    });
    const text=(value:string,x:number,y:number,size:number,face:Face='regular',color=ink,link?:string)=>{
        blocks.push({text:value,absolutePosition:{x,y},noWrap:true,font:face==='display'?'Outfit':'Inter',fontSize:size,bold:face!=='regular',color,...(link?{link}:{})});
    };
    // Measure against the exact embedded font files. Wrap long unbroken product names as well as prose.
    const wrap=(value:string,width:number,size:number,face:Face='regular',color=ink)=>{
        ctx.font=`100px Report-${face}`;
        const fits=(s:string)=>ctx.measureText(s).width*size/100<=width-2;
        const lines:string[]=[];
        let current='';
        const words=value.trim().replace(/\s+/g,' ').replace(/(^| )([aiksuvzo]) /gi,'$1$2\u00a0').split(' ');
        for(const word of words){
            const next=current?current+' '+word:word;
            if(fits(next)){current=next;continue;}
            if(current)lines.push(current);
            current='';
            for(const char of Array.from(word)){
                if(current&&!fits(current+char)){lines.push(current);current='';}
                current+=char;
            }
        }
        if(current)lines.push(current);
        const step=size*(face==='display'?1.14:1.34);
        return {height:lines.length*step,draw:(x:number,y:number)=>lines.forEach((s,i)=>text(s,x,y+i*step,size,face,color))};
    };
    const eyebrow=(page:number,total:number)=>{
        line(34,left,56,plan.accent??blue,2.1);
        text(t.checklist.toUpperCase(),64,28,8.5,'bold',blue);
        text(number(page)+'   /   '+number(total),515,28,9,'bold',muted);
    };
    const titleWidth=art.image?296:518;
    const nameSize=plan.title.length>48?18:plan.title.length>22?24:33;
    const name=wrap(plan.title,titleWidth-(icon?44:0),nameSize,'display');
    const subtitle=wrap(t.subtitle,titleWidth,12.5,'bold',blue);
    const summary=wrap(plan.summary,titleWidth,10.2,'regular',muted);
    const titleHeight=Math.max(icon?34:0,name.height);
    const heroHeight=Math.max(art.image?126:0,titleHeight+9+subtitle.height+6+summary.height);
    const firstTop=55+heroHeight+20;
    const running=wrap(plan.title,472,18,'display',blue);
    const nextTop=55+Math.max(23,running.height)+16;
    const groups=groupChecklist(plan,language);
    const rows=groups.flatMap((group,category)=>{
        const label=wrap(group.label,116,13,'display',blue);
        return group.items.map(item=>{
            const title=wrap(item.title,right-textX,11.1,'bold');
            const detail=wrap(item.detail,right-textX,10,'regular',muted);
            const categoryHeight=label.height+17;
            const height=title.height+(detail.height?detail.height+3:0);
            return {category,categoryHeight,height,title,detail,label,done:!!item.done};
        });
    });
    let pages=paginate(rows,firstTop,nextTop);
    if(pages.length===2){
        const compact=paginate(rows,firstTop,nextTop,true);
        if(compact.length===1)pages=compact;
    }
    const short=shareUrl.replace(/^https?:\/\//,'');
    const pitch=wrap(t.offer,302,9.5,'regular',muted);
    pages.forEach(({start,end,gap,padding,between},page)=>{
        if(page)blocks.push({text:'',pageBreak:'before'});
        eyebrow(page+1,pages.length);
        if(!page){
            const y=55+(heroHeight-titleHeight-9-subtitle.height-6-summary.height)/2;
            if(icon)blocks.push({image:icon,width:34,height:34,absolutePosition:{x:left,y:y+(titleHeight-34)/2}});
            name.draw(left+(icon?44:0),y+(titleHeight-name.height)/2);
            subtitle.draw(left,y+titleHeight+9);
            summary.draw(left,y+titleHeight+9+subtitle.height+6);
            if(art.image){
                const top=55+(heroHeight-120)/2;
                blocks.push({canvas:[{type:'rect',x:0,y:0,w:200,h:128,r:5,lineColor:rule,lineWidth:.7,color:'#F6F8FB'}],absolutePosition:{x:357,y:top-4}});
                blocks.push({image:art.image,width:192,height:120,absolutePosition:{x:361,y:top}});
            }
        }else{
            if(icon)blocks.push({image:icon,width:23,height:23,absolutePosition:{x:left,y:55}});
            running.draw(left+(icon?32:0),55);
        }
        let y=page?nextTop:firstTop, labelBottom=0;
        for(let i=start;i<end;i++){
            const row=rows[i];
            const first=i===start||row.category!==rows[i-1].category;
            if(first){
                line(y);
                y+=padding+gap*.5;
                labelBottom=y+row.categoryHeight;
                text(number(row.category+1),left,y,9,'bold','#577596');
                row.label.draw(left,y+15);
            }else{
                y+=between+gap*.5;
            }
            blocks.push({svg:mark(i,row.done),width:18,absolutePosition:{x:textX-23,y:y-1.6}});
            row.title.draw(textX,y);
            row.detail.draw(textX,y+row.title.height+3);
            y+=row.height+gap*.5;
            if(i+1===end||rows[i+1].category!==row.category)y=Math.max(y,labelBottom)+padding;
        }
        if(page!==pages.length-1){
            line(781);
            text(t.online, left,793,9,'regular',muted);
            ctx.font='100px Report-bold';
            text(short,right-ctx.measureText(short).width*.09,793,9,'bold',blue,shareUrl);
        }else{
            // The wordmark, short link and QR occupy fixed columns, independent of the last row's length.
            line(713,left,right,blue,1.15);
            blocks.push({svg:logo,width:112,absolutePosition:{x:left,y:728},link:'https://ptbk.io/'+language});
            pitch.draw(left,760);
            text('Pavol Hejný  ·  '+PROMPTBOOK_BRAND.contact,left,792,9.5,'bold',blue,'mailto:'+PROMPTBOOK_BRAND.contact);
            text(t.online,355,751,9,'regular',muted);
            text(short,355,766,10,'bold',blue,shareUrl);
            blocks.push({image:qr,width:78,height:78,absolutePosition:{x:479,y:727},link:shareUrl});
        }
    });
    const definition:TDocumentDefinitions={
        pageSize:'A4',pageMargins:0,defaultStyle:{font:'Inter',color:ink},
        info:{title:plan.title+' · '+t.subtitle,subject:t.checklist,author:'Promptbook'},
        content:blocks,
    };
    return renderBrowserPdf(definition);
}
