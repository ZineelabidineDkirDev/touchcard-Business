# Génère les couvertures de la carte Personnalisée : python3 scripts/generate-card-covers.py public/covers
import math,os,sys
OUT=sys.argv[1]
W,H=856,540
def pl(pts,stroke,op,sw=.5): return f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pts)}" fill="none" stroke="{stroke}" stroke-opacity="{op}" stroke-width="{sw}"/>'
def ribbon(stroke,op,y0=300,n=36,amp=70,sw=.5,x0=-10,x1=870):
    o=[]
    for j in range(n):
        ph=j*math.pi/n*2
        o.append(pl([(x,y0+amp*math.sin(x/95+ph)*(.55+.45*math.cos(x/260))+ (j-n/2)*1.2) for x in range(x0,x1,3)],stroke,op,sw))
    return "".join(o)
def rosette(cx,cy,R,a,k,n,stroke,op,sw=.45):
    o=[]
    for c in range(n):
        rot=2*math.pi*c/n/k
        o.append(pl([(cx+(R+a*math.sin(k*t))*math.cos(t+rot),cy+(R+a*math.sin(k*t))*math.sin(t+rot)) for t in [2*math.pi*i/1000 for i in range(1001)]],stroke,op,sw))
    return "".join(o)
def arcs(cx,cy,stroke,op,n=70,step=6,r0=40,sw=.5):
    return "".join(f'<circle cx="{cx}" cy="{cy}" r="{r0+i*step}" fill="none" stroke="{stroke}" stroke-opacity="{op}" stroke-width="{sw}"/>' for i in range(n))
def hair(stroke,op,gap=5,x0=430,sw=.5):
    return "".join(f'<line x1="{x}" y1="-10" x2="{x+260}" y2="550" stroke="{stroke}" stroke-opacity="{op}" stroke-width="{sw}"/>' for x in range(x0,1000,gap))
def flow(stroke,op,n=48,sw=.5):
    return "".join(pl([(x,120+i*7+40*math.sin(x/140+i*.08)+30*math.cos(x/230)) for x in range(-10,870,4)],stroke,op,sw) for i in range(n))
def star8(cx,cy,r):
    return " ".join(f"{cx+(r if k%2==0 else r*.7)*math.cos(math.pi/8*k+math.pi/16):.1f},{cy+(r if k%2==0 else r*.7)*math.sin(math.pi/8*k+math.pi/16):.1f}" for k in range(16))
def zellige(stroke,op,s=56,sw=.6):
    o=[]
    for x in range(0,W+s,s):
        for y in range(0,H+s,s):
            o.append(f'<polygon points="{star8(x,y,s*.42)}" fill="none" stroke="{stroke}" stroke-opacity="{op}" stroke-width="{sw}"/>')
    return "".join(o)
def veins(stroke):
    ds=['M-10 90 C 160 140, 260 30, 430 120 S 690 260, 870 170','M-10 400 C 130 330, 300 450, 480 360 S 720 290, 870 430','M280 -10 C 330 130, 250 230, 380 340 S 430 470, 350 560','M600 -10 C 590 110, 700 170, 650 300 S 720 450, 690 560']
    return "".join(f'<path d="{d}" fill="none" stroke="{stroke}" stroke-opacity="{o}" stroke-width="{w}"/>' for d,o,w in zip(ds,[.6,.5,.35,.4],[1.4,1.1,.8,1]))
def carbon():
    return ('<pattern id="cb" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="url(#c1)"/><rect x="6" y="6" width="6" height="6" fill="url(#c1)"/><rect x="6" width="6" height="6" fill="url(#c2)"/><rect y="6" width="6" height="6" fill="url(#c2)"/></pattern>'
      +lin([(0,'#2A2A2D'),(1,'#101012')],0,1,'c1')+lin([(0,'#2A2A2D'),(1,'#101012')],1,0,'c2'))
def engraved_diamonds(s_=46):
    o=[]
    for dx,dy,col,op in ((-1,-1,'#FFFFFF',.24),(1,1,'#000000',.7)):
        g=[]
        for x in range(-s_,W+s_,s_):
            for y in range(-s_,H+s_,s_):
                cx,cy=x+dx,y+dy
                g.append(f'M{cx} {cy-s_/2} L{cx+s_/2} {cy} L{cx} {cy+s_/2} L{cx-s_/2} {cy} Z')
        o.append(f'<path d="{" ".join(g)}" fill="none" stroke="{col}" stroke-opacity="{op}" stroke-width="1"/>')
    return "".join(o)
def holo():
    return ('<linearGradient id="hg" x1="0" y1="0" x2="1" y2=".6"><stop offset="0" stop-color="#9BE7FF" stop-opacity=".0"/><stop offset=".25" stop-color="#9BE7FF" stop-opacity=".32"/>'
            '<stop offset=".45" stop-color="#F7B6E3" stop-opacity=".32"/><stop offset=".65" stop-color="#FFF3A8" stop-opacity=".28"/><stop offset=".85" stop-color="#B8B2FF" stop-opacity=".32"/><stop offset="1" stop-color="#B8B2FF" stop-opacity="0"/></linearGradient>')
def lin(stops,x2=1,y2=1,id_="g"):
    return f'<linearGradient id="{id_}" x1="0" y1="0" x2="{x2}" y2="{y2}">'+"".join(f'<stop offset="{o}" stop-color="{c}"/>' for o,c in stops)+'</linearGradient>'
def rad(stops,cx=.8,cy=.1,r=1.1):
    return f'<radialGradient id="g" cx="{cx}" cy="{cy}" r="{r}">'+"".join(f'<stop offset="{o}" stop-color="{c}"/>' for o,c in stops)+'</radialGradient>'
COMMON=('<linearGradient id="sh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".07"/><stop offset=".65" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'
 '<filter id="br" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.0015 0.85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>'
 '<filter id="gr"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .06 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>'
 '<linearGradient id="fd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="mk"><rect width="856" height="540" fill="url(#fd)"/></mask>')
P1='M18 48.5 37.2 20.8A19 19 0 0 1 53 12.5h57.4a3.8 3.8 0 0 1 3.2 5.8L96.2 48a22 22 0 0 1-18.5 10H21.2A4 4 0 0 1 18 48.5Z'
P2='M39 66.5a8 8 0 0 1 8-8h31.4a8 8 0 0 1 4.2 1.2l28.2 17.6a8 8 0 0 1 3.8 6.8v29.2a5.2 5.2 0 0 1-7.9 4.4L47 88.1a16 16 0 0 1-8-13.8V66.5Z'
def card(defs,base,motif,light=False,extra=""):
    col='#0A0703' if light else '#FFFFFF'
    wm=f'<g id="wm" transform="translate(318 160) scale(1.72)" fill="{col}" fill-opacity=".08"><path d="{P1}"/><path d="{P2}"/></g>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs>{defs}{COMMON}</defs>{base}'
            f'<g mask="url(#mk)">{motif}</g>{extra}{wm}<rect width="856" height="540" fill="url(#sh)"/></svg>\n')
B='<rect width="856" height="540" fill="url(#g)"/>'
BR=lambda o:f'<rect width="856" height="540" fill="#fff" filter="url(#br)" opacity="{o}"/>'
GR='<rect width="856" height="540" fill="#fff" filter="url(#gr)"/>'
c={
 'noir-mat':card(rad([(0,'#26262A'),(.6,'#111113'),(1,'#060607')]),B+GR,engraved_diamonds()),
 'platine':card(lin([(0,'#E9EBEE'),(.35,'#C4C8CE'),(.55,'#F4F5F7'),(.8,'#AEB3BA'),(1,'#D9DCE0')],1,.35),B+BR(.45),ribbon('#3E434B',.38,n=28,sw=.7),True),
 'or':card(lin([(0,'#E7CD8A'),(.3,'#B88D3E'),(.55,'#F1DC9E'),(.8,'#A47A2F'),(1,'#D6B566')],1,.35),B+BR(.4),rosette(700,270,150,70,10,18,'#5A3E0E',.35,sw=.7),True),
 'bleu-saphir':card(rad([(0,'#1E4FD0'),(.55,'#0B2470'),(1,'#050F33')]),B+GR,flow('#C9D7FF',.34,n=40,sw=.7)),
 'vert-emeraude':card(rad([(0,'#1F7A5A'),(.55,'#0C4434'),(1,'#04211A')],.15,.1),B+GR,arcs(900,600,'#D6FBEA',.3,n=60,step=7,sw=.8)),
 'bordeaux':card(rad([(0,'#8E2335'),(.6,'#4E0F1C'),(1,'#25060D')],.85,.15),B+GR,ribbon('#F6D3B0',.34,y0=270,amp=90,n=28,sw=.7)),
 'or-rose':card(lin([(0,'#F3D3C6'),(.35,'#D79E8A'),(.6,'#F6DDD2'),(1,'#C08672')],1,.5),B+BR(.35),flow('#6E3B2C',.32,n=40,sw=.7),True),
 'carbone':card(carbon(),'<rect width="856" height="540" fill="#141416"/><rect width="856" height="540" fill="url(#cb)"/>',hair('#D8DCE2',.08,9),False,'<path d="M600 0 L618 0 L438 540 L420 540 Z" fill="#C9CDD3" fill-opacity=".28"/><path d="M630 0 L636 0 L456 540 L450 540 Z" fill="#C9CDD3" fill-opacity=".2"/>'),
 'nacre':card(holo()+lin([(0,'#FBFAF7'),(.4,'#EFEDE8'),(.6,'#F7F3EE'),(1,'#E6E3DC')])+lin([(0,'#C9E4F5'),(.33,'#F3D6E8'),(.66,'#E9F3D2'),(1,'#D6D2F3')],1,.2,'ir'),B+'<rect width="856" height="540" fill="url(#ir)" opacity=".3"/>',ribbon('#7D776A',.3,n=28,sw=.7),True,'<rect x="0" y="0" width="856" height="540" fill="url(#hg)"/>'),
 'titane':card(lin([(0,'#5B5F66'),(.4,'#3A3D43'),(.6,'#62666D'),(1,'#2C2E33')],1,.4),B+BR(.22),rosette(700,270,140,60,9,16,'#E3E6EA',.28,sw=.7)),
 'marbre-noir':card(rad([(0,'#2B2926'),(.6,'#141311'),(1,'#080706')],.3,.2),B+GR,veins('#D9B967')),
 'zellige-nuit':card(rad([(0,'#17306E'),(.6,'#0B1638'),(1,'#050A1C')],.7,.2),B+GR,zellige('#D9B967',.4,sw=.8)),
}
for f in os.listdir(OUT):
    if f.endswith('.svg'): os.remove(os.path.join(OUT,f))
for k,v in c.items(): open(os.path.join(OUT,k+'.svg'),'w').write(v)
print(len(c))
