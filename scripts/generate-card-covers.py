# Génère les couvertures de la carte Personnalisée : python3 scripts/generate-card-covers.py public/covers
# Deux familles : drapé satiné (vagues de lumière floutées) et vagues lumineuses courbes.
import math, os, sys
OUT = sys.argv[1]
W, H = 856, 540
MOTIF_OPACITY = 0.4
P1 = 'M18 48.5 37.2 20.8A19 19 0 0 1 53 12.5h57.4a3.8 3.8 0 0 1 3.2 5.8L96.2 48a22 22 0 0 1-18.5 10H21.2A4 4 0 0 1 18 48.5Z'
P2 = 'M39 66.5a8 8 0 0 1 8-8h31.4a8 8 0 0 1 4.2 1.2l28.2 17.6a8 8 0 0 1 3.8 6.8v29.2a5.2 5.2 0 0 1-7.9 4.4L47 88.1a16 16 0 0 1-8-13.8V66.5Z'

def curve(y0, a1, f1, p1, a2, f2, p2, x0=-60, x1=920, step=8):
    return [(x, y0 + a1 * math.sin(x / f1 + p1) + a2 * math.sin(x / f2 + p2)) for x in range(x0, x1 + 1, step)]

def band(top, thick):
    pts = top + [(x, y + thick * (0.6 + 0.4 * math.sin(x / 160))) for x, y in reversed(top)]
    return "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + " Z"

def line(pts):
    return "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts)

def satin(dark, mid, light, highlight, seed=0, light_text=False):
    defs = (f'<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{dark}"/><stop offset=".55" stop-color="{mid}"/><stop offset="1" stop-color="{dark}"/></linearGradient>'
            f'<linearGradient id="lt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{light}" stop-opacity=".85"/><stop offset=".5" stop-color="{light}" stop-opacity=".25"/><stop offset="1" stop-color="{light}" stop-opacity="0"/></linearGradient>'
            '<linearGradient id="sd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>'
            '<filter id="b24" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="24"/></filter>'
            '<filter id="b12" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="12"/></filter>'
            '<filter id="b4" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="4"/></filter>')
    body = '<rect width="856" height="540" fill="url(#bg)"/>'
    # Trois grands plis de tissu : ombre sous le pli, lumière sur le pli, arête brillante douce.
    folds = [(170, 85, 240, 0.4, 150), (330, 75, 210, 2.3, 140), (470, 60, 260, 4.0, 120)]
    for i, (y0, a, f, ph, th) in enumerate(folds):
        top = [(x, y0 + a * math.sin(x / f + ph + seed) + 18 * math.sin(x / 95 + ph * 1.7 + seed)) for x in range(-80, 941, 8)]
        shadow = [(x, y + 26) for x, y in top]
        body += f'<path d="{band(shadow, th)}" fill="url(#sd)" filter="url(#b24)"/>'
        body += f'<path d="{band(top, th * .7)}" fill="url(#lt)" filter="url(#b24)" opacity="{.75 - i * .12:.2f}"/>'
        body += f'<path d="{line(top)}" fill="none" stroke="{highlight}" stroke-opacity=".45" stroke-width="10" filter="url(#b12)"/>'
        body += f'<path d="{line(top)}" fill="none" stroke="{highlight}" stroke-opacity=".55" stroke-width="2.5" filter="url(#b4)"/>'
    return defs, body, light_text

def swoosh(dark, mid, edge, accent_edge=None, light_text=False, tone="#FFFFFF"):
    e2 = accent_edge or edge
    defs = (f'<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{mid}"/><stop offset="1" stop-color="{dark}"/></linearGradient>'
            f'<linearGradient id="ed" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="{edge}" stop-opacity="0"/><stop offset=".5" stop-color="{edge}"/><stop offset="1" stop-color="{edge}" stop-opacity=".15"/></linearGradient>'
            f'<linearGradient id="ed2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{e2}" stop-opacity=".1"/><stop offset=".45" stop-color="{e2}"/><stop offset="1" stop-color="{e2}" stop-opacity="0"/></linearGradient>'
            f'<linearGradient id="lf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{tone}" stop-opacity=".16"/><stop offset="1" stop-color="{tone}" stop-opacity=".02"/></linearGradient>'
            '<linearGradient id="dk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>'
            '<filter id="b2"><feGaussianBlur stdDeviation="1.2"/></filter><filter id="b10" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10"/></filter>')
    big = "M-20 560 C 140 430, 300 330, 470 270 C 620 215, 760 120, 880 -20"
    leaf_a = "M90 -20 C 220 110, 300 300, 330 560"
    leaf_b = "M90 -20 C 160 140, 210 330, 250 560"
    corner = "M600 560 C 690 450, 780 390, 880 370"
    body = '<rect width="856" height="540" fill="url(#bg)"/>'
    body += f'<path d="{big} L 880 560 Z" fill="url(#dk)"/>'
    body += f'<path d="{leaf_a} L 250 560 C 210 330, 160 140, 90 -20 Z" fill="url(#lf)"/>'
    body += f'<path d="{corner} L 880 560 Z" fill="url(#lf)"/>'
    for d, g in ((big, "ed"), (leaf_a, "ed2"), (leaf_b, "ed2"), (corner, "ed2")):
        w = 2.4 if d in (big, leaf_a) else 1.4
        body += f'<path d="{d}" fill="none" stroke="url(#{g})" stroke-width="{w * 5:.1f}" stroke-opacity=".35" filter="url(#b10)"/>'
        body += f'<path d="{d}" fill="none" stroke="url(#{g})" stroke-width="{w}" filter="url(#b2)"/>'
    return defs, body, light_text

def svg(parts):
    defs, body, light = parts
    col = '#0A0703' if light else '#FFFFFF'
    wm = f'<g transform="translate(318 160) scale(1.72)" fill="{col}" fill-opacity=".07"><path d="{P1}"/><path d="{P2}"/></g>'
    # Motifs à faible opacité : le fond reste plein, les drapés et vagues restent discrets.
    cut = body.index("/>") + 2
    body = body[:cut] + f'<g opacity="{MOTIF_OPACITY}">' + body[cut:] + "</g>"
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs>{defs}</defs>{body}{wm}</svg>\n'

COVERS = {
    "noir-mat": satin("#050506", "#1E1E22", "#8E8E96", "#C9C9D2", 0.0),
    "platine": satin("#9EA4AC", "#E4E7EB", "#FFFFFF", "#FFFFFF", 0.7, True),
    "or": satin("#8A6421", "#D9B867", "#FFF1C2", "#FFF4D0", 1.4, True),
    "bleu-saphir": satin("#04102E", "#123A9C", "#5C8BFF", "#A9C3FF", 2.1),
    "vert-emeraude": satin("#021A12", "#0E5A40", "#3FD39A", "#9AF0CB", 2.8),
    "bordeaux": satin("#2A0507", "#8C1C1A", "#FF6B55", "#FF9C85", 3.5),
    "or-rose": satin("#9C5F4E", "#E2AC98", "#FFE3D8", "#FFEDE6", 4.2, True),
    "carbone": swoosh("#060607", "#2A2B30", "#C9CED8"),
    "nacre": swoosh("#CDD0D6", "#FFFFFF", "#7E8592", light_text=True, tone="#000000"),
    "titane": swoosh("#050B1C", "#1C2B4D", "#9FB4E0"),
    "marbre-noir": swoosh("#050505", "#1E1B16", "#E2C275", "#B8953F"),
    "zellige-nuit": satin("#030817", "#0F2254", "#C8A24A", "#E9CF83", 5.0),
}

for f in os.listdir(OUT):
    if f.endswith(".svg"):
        os.remove(os.path.join(OUT, f))
for k, v in COVERS.items():
    open(os.path.join(OUT, k + ".svg"), "w").write(svg(v))
print(len(COVERS))
