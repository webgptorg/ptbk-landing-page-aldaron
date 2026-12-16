"""Generate the CZ/EN one-page technical brief from the same content as the IT page."""
from pathlib import Path
import json
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.utils import ImageReader

root = Path(__file__).resolve().parents[2]
data = json.loads((root / 'businesses/new/technicalBrief.json').read_text())
for font, filename in [('Barlow', 'Barlow-Regular.ttf'), ('BarlowBold', 'Barlow-Bold.ttf')]:
    pdfmetrics.registerFont(TTFont(font, str(root / 'public/fonts/promptbook' / filename)))
pdfmetrics.registerFontFamily('Barlow', normal='Barlow', bold='BarlowBold')
W,H = A4
navy = colors.HexColor('#17386c')
ink = colors.HexColor('#1b2739')
muted = colors.HexColor('#536477')
line = colors.HexColor('#e3e8ef')
style = ParagraphStyle('body', fontName='Barlow', fontSize=10.4, leading=12.5, textColor=ink)
description = ParagraphStyle('description', parent=style, fontSize=11.2, leading=14)
small = ParagraphStyle('small', parent=style, fontSize=9.6, leading=11.6, textColor=muted)
def para(canvas, text, x, y, width, st=style):
    p=Paragraph(text, st); _,height=p.wrap(width, H); p.drawOn(canvas, x, y-height)
    return y-height
def section(canvas,title,rows,x,y,width):
    canvas.setFillColor(navy); canvas.setFont('BarlowBold',14)
    canvas.drawString(x,y-14,title); y-=23
    for label, content in rows:
        y=para(canvas, f'<b>{escape(label)}</b> — {escape(content)}',x,y,width)-8
    return y
for locale, copy in data.items():
    dest=root / 'public/docs' / f'promptbook-it-{locale}.pdf'
    c=Canvas(str(dest), pagesize=A4, pageCompression=1)
    c.setTitle(copy['title']); c.setAuthor('Promptbook | AI Web s.r.o.')
    left=34; right=W-34; width=right-left
    c.setFillColor(navy); c.rect(0,H-8,W,8,fill=1,stroke=0)
    logo=ImageReader(str(root/'public/brand/promptbook-lockup-light.png'))
    iw,ih=logo.getSize(); lw=112; lh=lw*ih/iw
    c.drawImage(logo,left,H-30-lh,lw,lh,mask='auto')
    c.setFillColor(navy); c.setFont('BarlowBold',26); c.drawString(left,H-82,copy['title'])
    y=para(c,escape(copy['intro']),left,H-95,width,description)-15
    gap=25; col=(width-gap)/2; split=left+col+gap
    yleft=section(c,copy['architectureTitle'],copy['architecture'],left,y,col)
    yleft=section(c,copy['parametersTitle'],copy['parameters'],left,yleft-5,col)
    yright=section(c,copy['pilotTitle'],copy['pilot'],split,y,col)
    yright=para(c,escape(copy['boundary']),split,yright-7,col,small)-12
    c.setFillColor(navy); c.setFont('BarlowBold',13)
    c.drawString(split,yright-13,'Další podklady' if locale=='cs' else 'Further resources')
    yright-=25
    for label,url in [('ptbk.io/'+locale+'/it','https://ptbk.io/'+locale+'/it'),('ptbk.io/'+locale+'/bezpecnost','https://ptbk.io/'+locale+'/bezpecnost'),('ptbk.io/'+locale+'/open-source','https://ptbk.io/'+locale+'/open-source'),('github.com/webgptorg/promptbook','https://github.com/webgptorg/promptbook'),('pavol@ptbk.io','mailto:pavol@ptbk.io')]:
        c.setFont('Barlow',10.4); c.setFillColor(navy); c.drawString(split,yright-11,label)
        c.linkURL(url,(split,yright-13,split+pdfmetrics.stringWidth(label,'Barlow',10.4),yright+1),relative=0)
        yright-=18
    assert min(yleft,yright)>45, f'{locale} content overflow: {yleft} {yright}'
    c.setStrokeColor(line); c.line(left,39,right,39); c.line(left+col+gap/2,y+2,left+col+gap/2,47)
    c.setFillColor(muted); c.setFont('Barlow',9); c.drawString(left,24,'Promptbook | AI Web s.r.o.'); c.drawRightString(right,24,'ptbk.io')
    c.showPage(); c.save()
    print(dest, 'space remaining', round(min(yleft,yright)-45))
