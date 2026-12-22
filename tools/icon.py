"""Draws the Horus Heresy Reading Guide icon: a laurelled skull burning out of an open book.
Usage: python3 tools/icon.py OUTDIR   -> icon.svg (full bleed), icon-maskable.svg, favicon.svg, art.svg
Render them to PNG with any browser: 180, 192 and 512 for the icon, 512 for the maskable one, 32 for the tab."""
import math, random, sys, pathlib
OUTDIR = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.')
CX = 512

def hexrgb(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def mix(a, b, t): a, b = hexrgb(a), hexrgb(b); return '#%02x%02x%02x' % tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def lit(t): return mix('#8d7350', '#fffaf0', t)      # bone, left half (towards the light)
def shd(t): return mix('#4b3826', '#d9caaf', t)      # bone, right half
def X(x, side): return CX + x * side
def pts(ps, side=1): return ' '.join(f'{X(x, side):.1f},{y:.1f}' for x, y in ps)

DEFS = '''<defs>
<radialGradient id="bg" cx="512" cy="500" r="720" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4d0a0d"/><stop offset=".42" stop-color="#26070a"/><stop offset=".78" stop-color="#0f0507"/><stop offset="1" stop-color="#080406"/></radialGradient>
<linearGradient id="f1" x1="0" y1="800" x2="0" y2="40" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#cf1d1d"/><stop offset=".5" stop-color="#a8121a"/><stop offset="1" stop-color="#6e0b13"/></linearGradient>
<linearGradient id="f2" x1="0" y1="800" x2="0" y2="150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff6f20"/><stop offset=".5" stop-color="#ea3b1d"/><stop offset="1" stop-color="#c41b1b"/></linearGradient>
<linearGradient id="f3" x1="0" y1="790" x2="0" y2="340" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd052"/><stop offset=".42" stop-color="#ff9a2c"/><stop offset="1" stop-color="#f4531e"/></linearGradient>
<radialGradient id="halo" cx="512" cy="520" r="480" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff5a1f" stop-opacity=".85"/><stop offset=".55" stop-color="#c3161b" stop-opacity=".45"/><stop offset="1" stop-color="#7a0b12" stop-opacity="0"/></radialGradient>
<radialGradient id="sock" cx=".5" cy=".62" r=".62"><stop offset="0" stop-color="#7d1009"/><stop offset=".55" stop-color="#2d0505"/><stop offset="1" stop-color="#0d0203"/></radialGradient>
<radialGradient id="eye"><stop offset="0" stop-color="#fffbe0"/><stop offset=".2" stop-color="#ffd45a"/><stop offset=".42" stop-color="#ff6d1c"/><stop offset=".75" stop-color="#e2230f" stop-opacity=".45"/><stop offset="1" stop-color="#e2230f" stop-opacity="0"/></radialGradient>
<linearGradient id="pl" x1="104" y1="0" x2="512" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e0d2b9"/><stop offset=".42" stop-color="#fbf4e6"/><stop offset=".74" stop-color="#ffe9bd"/><stop offset=".92" stop-color="#ffbf5c"/><stop offset="1" stop-color="#ff8e2b"/></linearGradient>
<linearGradient id="pr" x1="920" y1="0" x2="512" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#bfae92"/><stop offset=".42" stop-color="#e8dcc6"/><stop offset=".74" stop-color="#ffe0a8"/><stop offset=".92" stop-color="#ffb450"/><stop offset="1" stop-color="#ff8424"/></linearGradient>
<linearGradient id="rim" x1="0" y1="260" x2="0" y2="740" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffb14a" stop-opacity="0"/><stop offset=".45" stop-color="#ff9a35"/><stop offset="1" stop-color="#ffd98a"/></linearGradient>
<radialGradient id="gut" cx="512" cy="776" r="150" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 233) scale(1 .7)"><stop offset="0" stop-color="#ffeec2"/><stop offset=".3" stop-color="#ffb54a" stop-opacity=".9"/><stop offset=".65" stop-color="#ff6a1f" stop-opacity=".5"/><stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></radialGradient>
<filter id="b4" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="b10" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="10"/></filter>
<filter id="b26" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="26"/></filter>
</defs>'''

# ---------- flames: one side given as valley / tip points, curved so every tongue licks upwards, then mirrored ----------
def flame(top, tips, valleys, foot, base):
    """Down the left side: top tip, valley, tip, valley, ... foot. Returns a closed, symmetrical path."""
    segs, p = [], top
    for i, v in enumerate(valleys):
        w = max(26, abs(v[0] - p[0]) * .5)
        segs.append(((p[0] + (8 if i else -6), p[1] + (v[1] - p[1]) * .42), (v[0] - w * .55, v[1] - (v[1] - p[1]) * .42), v)); p = v
        if i < len(tips):
            t = tips[i]; h = p[1] - t[1]
            segs.append(((p[0] - 4, p[1] - h * .46), (t[0] + (p[0] - t[0]) * .34, t[1] + h * .34), t)); p = t
    segs.append(((p[0] + 10, p[1] + (foot[1] - p[1]) * .4), (foot[0] - 58, foot[1] - (foot[1] - p[1]) * .3), foot))
    left = ' '.join(f'C{a[0]:.0f} {a[1]:.0f} {b[0]:.0f} {b[1]:.0f} {q[0]:.0f} {q[1]:.0f}' for a, b, q in segs)
    m = lambda q: (1024 - q[0], q[1])
    back, prev = [], [top] + [q for _, _, q in segs]
    for i in range(len(segs) - 1, -1, -1):
        a, b, q = m(segs[i][0]), m(segs[i][1]), m(prev[i])
        back.append(f'C{b[0]:.0f} {b[1]:.0f} {a[0]:.0f} {a[1]:.0f} {q[0]:.0f} {q[1]:.0f}')
    return f'M{top[0]} {top[1]} {left} L{foot[0]} {base} L{1024 - foot[0]} {base} L{1024 - foot[0]} {foot[1]} ' + ' '.join(back) + ' Z'

FL1 = flame((512, 26), [(360, 54), (206, 122), (92, 252), (38, 430)], [(438, 196), (312, 262), (200, 372), (122, 520)], (150, 740), 790)
FL2 = flame((512, 118), [(338, 168), (186, 256), (112, 392), (92, 560)], [(424, 272), (290, 366), (204, 474), (168, 616)], (212, 760), 790)
FL3 = flame((512, 330), [(226, 356), (160, 500), (150, 632)], [(318, 466), (246, 562), (224, 676)], (270, 774), 790)

def flames():
    return [f'<path d="{FL1}" fill="#c01a1a" filter="url(#b26)" opacity=".8"/>', f'<path d="{FL1}" fill="url(#f1)"/>',
            f'<path d="{FL2}" fill="url(#f2)"/>', f'<path d="{FL3}" fill="url(#f3)"/>',
            '<ellipse cx="512" cy="430" rx="232" ry="282" fill="#7a0e12" filter="url(#b26)" opacity=".8"/>']

# ---------- skull ----------
OUT = [(0,184),(84,194),(150,232),(192,296),(202,372),(188,436),(172,458),(196,492),(194,536),(158,592),(116,618),(104,660),(98,728),(50,746),(0,750)]
FACETS = [
 ([(0,184),(84,194),(58,318),(0,342)],1.0), ([(84,194),(150,232),(126,342),(58,318)],.86), ([(150,232),(192,296),(126,342)],.70),
 ([(192,296),(202,372),(160,404),(126,342)],.50), ([(202,372),(188,436),(172,458),(160,404)],.28),
 ([(0,342),(58,318),(66,402),(26,446),(0,438)],.93), ([(58,318),(126,342),(116,392),(66,402)],.80), ([(126,342),(160,404),(116,392)],.60),
 ([(26,446),(66,402),(116,392),(120,424),(34,472)],1.0), ([(116,392),(160,404),(172,458),(156,442),(120,424)],.72),
 ([(0,438),(26,446),(34,472),(22,520),(0,540)],.62), ([(34,472),(44,522),(30,566),(0,540),(22,520)],.80),
 ([(172,458),(196,492),(166,500),(156,442)],.90), ([(196,492),(194,536),(138,546),(166,500)],.78), ([(194,536),(158,592),(112,574),(138,546)],.55),
 ([(44,522),(76,552),(138,546),(112,574),(60,588),(30,566)],.92), ([(158,592),(116,618),(84,606),(112,574)],.24),
 ([(30,566),(60,588),(84,606),(70,650),(34,640),(34,612)],.74), ([(112,574),(84,606),(60,588)],.42), ([(84,606),(116,618),(104,660),(70,650)],.30),
 ([(0,606),(34,612),(34,640),(0,650)],.66), ([(0,650),(34,640),(70,650),(104,660),(102,684),(0,694)],.56)]
SOCKET = [(36,478),(118,430),(156,446),(162,494),(132,540),(78,548),(46,520)]
NOSE = [(0,538),(22,568),(34,614),(16,626),(0,606)]
CRACK = [([(20,186),(6,232),(30,262),(12,306),(40,342),(28,378),(50,404)],11,1.5), ([(12,306),(-16,334),(-12,362),(-30,384)],5,1), ([(30,262),(58,276),(66,300)],5,1)]

def skull(shadow=True):
    A = []
    whole = ' '.join([pts(OUT, 1), pts(OUT[::-1], -1)])
    if shadow: A.append(f'<polygon points="{whole}" fill="#1a0406" stroke="#1a0406" stroke-width="26" stroke-linejoin="round" filter="url(#b10)" opacity=".75"/>')
    A.append(f'<polygon points="{whole}" fill="#24090a" stroke="#24090a" stroke-width="13" stroke-linejoin="round"/>')
    for ps, t in FACETS:
        for side, tone in ((-1, lit), (1, shd)):
            c = tone(t); A.append(f'<polygon points="{pts(ps, side)}" fill="{c}" stroke="{c}" stroke-width="1.2" stroke-linejoin="round"/>')
    for side in (-1, 1):
        A.append(f'<polygon points="{pts(SOCKET, side)}" fill="url(#sock)" stroke="#1c0506" stroke-width="7" stroke-linejoin="round"/><circle cx="{CX + side * 102}" cy="498" r="52" fill="url(#eye)"/>')
    A.append(f'<polygon points="{pts(NOSE, 1)} {pts(NOSE[::-1], -1)}" fill="#160304" stroke="#160304" stroke-width="6" stroke-linejoin="round"/>')
    A.append('<path d="M408 676 C470 690 554 690 616 676 L611 734 C574 752 450 752 413 734 Z" fill="#1a0506"/>')
    xs = [-96, -73, -49, -25, 0, 25, 49, 73, 96]
    for i in range(8):
        x0, x1 = xs[i] + 2.4, xs[i + 1] - 2.4; m = (x0 + x1) / 2; k = abs(m) / 96
        top, bot, can = 690 - k * 8, 738 - k * 10, 10 if i in (1, 6) else 0
        c = lit(.95 - .25 * k) if i < 4 else shd(.97 - .25 * k)
        A.append(f'<path d="M{CX+x0:.1f} {top:.1f} L{CX+x1:.1f} {top:.1f} L{CX+x1-2:.1f} {bot-6:.1f} L{CX+m:.1f} {bot+4+can:.1f} L{CX+x0+2:.1f} {bot-6:.1f} Z" fill="{c}" stroke="{c}" stroke-width="2" stroke-linejoin="round"/>')
    def fissure(ps, w0, w1):
        n = len(ps); l, r = [], []
        for i, (x, y) in enumerate(ps):
            w = w0 + (w1 - w0) * i / (n - 1); d = 3 if i % 2 else -3
            l.append((x - w, y + d)); r.append((x + w, y - d))
        return pts(l + r[::-1])
    A += [f'<polygon points="{fissure(p, a + 7, b + 3)}" fill="#3a1009"/>' for p, a, b in CRACK]
    A += [f'<polygon points="{fissure(p, a + 2, b + 1)}" fill="#ff5a1a" filter="url(#b4)"/><polygon points="{fissure(p, a, b)}" fill="#ff8a24"/><polygon points="{fissure(p, a * .5, b * .5)}" fill="#ffe08a"/>' for p, a, b in CRACK]
    A += [f'<polyline points="{pts(OUT[3:12], s)}" fill="none" stroke="url(#rim)" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>' for s in (-1, 1)]
    return A

# ---------- laurel ----------
def leaf(x, y, ang, l, w, light, dark):
    return (f'<g transform="translate({x:.1f} {y:.1f}) rotate({ang:.1f})"><path d="M0 0 C{l*.22:.1f} {-w:.1f} {l*.66:.1f} {-w*.86:.1f} {l:.1f} 0 C{l*.66:.1f} {w*.86:.1f} {l*.22:.1f} {w:.1f} 0 0Z" fill="{dark}" stroke="#2b0f06" stroke-width="7" stroke-linejoin="round"/>'
            f'<path d="M0 0 C{l*.22:.1f} {-w:.1f} {l*.66:.1f} {-w*.86:.1f} {l:.1f} 0 Z" fill="{light}"/></g>')
def laurel():
    L = []
    for i in range(6):
        t = i / 5; a = math.radians(187 + t * 55.5); R = 214
        x, y, tan, s = 512 + R * math.cos(a), 396 + R * math.sin(a), math.degrees(a) + 90, 1.08 - .26 * t
        L += [(x, y, tan + 16, 112 * s, 27 * s, 1), (x, y, tan - 36, 126 * s, 32 * s, 0)]
    return ([leaf(x, y, an, l, w, '#ffe392' if k == 0 else '#f6c052', '#c4841f' if k == 0 else '#935409') for x, y, an, l, w, k in L] +
            [leaf(1024 - x, y, 180 - an, l, w, '#b8761d' if k == 0 else '#8a4e0c', '#f0b74c' if k == 0 else '#cf8f2c') for x, y, an, l, w, k in L])

# ---------- book ----------
def book():
    A = ['<path d="M84 742 C250 700 424 716 512 804 C600 716 774 700 940 742 L954 890 C784 850 612 866 512 948 C412 866 240 850 70 890 Z" fill="#120305" stroke="#120305" stroke-width="14" stroke-linejoin="round"/>',
         '<path d="M84 742 C250 700 424 716 512 804 L512 948 C412 866 240 850 70 890 Z" fill="#bd141d"/><path d="M940 742 C774 700 600 716 512 804 L512 948 C612 866 784 850 954 890 Z" fill="#830d15"/>',
         '<path d="M106 712 C262 672 426 688 512 770 L512 916 C420 838 254 824 98 860 Z" fill="#bca781"/><path d="M918 712 C762 672 598 688 512 770 L512 916 C604 838 770 824 926 860 Z" fill="#927d5a"/>']
    for k in range(4):
        y = 846 - k * 15
        A.append(f'<path d="M100 {y} C256 {y-37} 420 {y-23} 512 {y+55}" stroke="#7a6442" stroke-width="4" fill="none" opacity=".55"/><path d="M924 {y} C768 {y-37} 604 {y-23} 512 {y+55}" stroke="#57432a" stroke-width="4" fill="none" opacity=".6"/>')
    A.append('<path d="M106 712 C262 672 426 688 512 770 L512 854 C424 780 258 764 101 800 Z" fill="url(#pl)"/><path d="M918 712 C762 672 598 688 512 770 L512 854 C600 780 766 764 923 800 Z" fill="url(#pr)"/>')
    for k in range(3):
        d = 22 + k * 21
        A.append(f'<path d="M150 {706+d} C262 {682+d} 340 {688+d} 408 {714+d}" stroke="#a58c62" stroke-width="5" fill="none" opacity=".5" stroke-linecap="round"/><path d="M874 {706+d} C762 {682+d} 684 {688+d} 616 {714+d}" stroke="#7f6640" stroke-width="5" fill="none" opacity=".5" stroke-linecap="round"/>')
    A.append('<ellipse cx="512" cy="776" rx="150" ry="105" fill="url(#gut)" style="mix-blend-mode:screen"/>')
    return A

def embers():
    random.seed(23); A = []
    for a, r, s, c, o in [(199, 470, 11, '#ffb347', .9), (207, 492, 8, '#ff7a2a', .8), (214, 452, 13, '#ffd98a', .95), (222, 500, 9, '#ffb347', .8), (229, 470, 8, '#ff7a2a', .9), (238, 505, 12, '#ffb347', .9), (247, 478, 8, '#ffd98a', .8), (257, 512, 10, '#ff7a2a', .8),
                          (283, 508, 11, '#ffb347', .9), (293, 480, 8, '#ffd98a', .8), (301, 505, 9, '#ff7a2a', .85), (311, 468, 13, '#ffb347', .95), (318, 500, 8, '#ffd98a', .8), (326, 470, 10, '#ff7a2a', .9), (333, 497, 12, '#ffb347', .85), (341, 470, 8, '#ffd98a', .9)]:
        x, y = 512 + r * math.cos(math.radians(a)), 540 + r * math.sin(math.radians(a))
        A.append(f'<rect x="{-s/2}" y="{-s/2}" width="{s}" height="{s}" transform="translate({x:.0f} {y:.0f}) rotate({random.uniform(10, 80):.0f})" fill="{c}" opacity="{o}"/>')
    return A

BG = '<rect width="1024" height="1024" fill="url(#bg)"/>'
HALO = '<circle cx="512" cy="520" r="480" fill="url(#halo)"/>'
def art(): return [HALO] + flames() + skull() + laurel() + book() + embers()
def svg(body, box='0 0 1024 1024'): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}">{DEFS}' + '\n'.join(body) + '</svg>'

if __name__ == '__main__':
    OUTDIR.mkdir(parents=True, exist_ok=True)
    (OUTDIR / 'icon.svg').write_text(svg([BG] + art()))
    # Android crops icons to a circle: keep everything that matters inside the middle 80%.
    (OUTDIR / 'icon-maskable.svg').write_text(svg([BG, '<g transform="translate(512 520) scale(.76) translate(-512 -500)">'] + art() + ['</g>']))
    # Browser tab: just the skull, big, on a rounded tile.
    (OUTDIR / 'favicon.svg').write_text(svg(['<clipPath id="r"><rect width="1024" height="1024" rx="210"/></clipPath><g clip-path="url(#r)">', BG, HALO,
        '<g transform="translate(512 512) scale(1.42) translate(-512 -462)">'] + skull(False) + laurel() + ['</g></g>']))
    # Transparent art, for the share card and the page itself.
    (OUTDIR / 'art.svg').write_text(svg(art()))
