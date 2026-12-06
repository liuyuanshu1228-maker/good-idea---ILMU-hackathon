# Generates the Lettuce Eat app icon (SVG + PNG sizes). Run: pip install cairosvg && python3 scripts/app-icon.py
# then copy icon.svg -> app/icon.svg, apple-icon.png -> app/apple-icon.png, icon-*.png + icon*.svg -> public/icons/.
import math, cairosvg, sys
def scallop(cx,cy,r,amp,n,phase=0,squash=1.0):
    pts=[]
    for i in range(361):
        t=math.radians(i)
        rr=r+amp*abs(math.sin(n*t/2+phase))
        pts.append((cx+rr*math.cos(t), cy+rr*math.sin(t)*squash))
    return "M"+" L".join(f"{x:.1f},{y:.1f}" for x,y in pts)+"Z"
def svg(pad=0, bg=True):
    # pad: scale factor for content (maskable safe zone)
    s=1-pad
    head=f'''
  <g transform="translate(256 256) scale({s}) translate(-256 -256)">
    <g>
      <ellipse cx="256" cy="430" rx="150" ry="18" fill="#3b2f22" opacity=".10"/>
      <path d="{scallop(256,268,168,14,14,0,0.96)}" fill="#3f7a2e"/>
      <path d="{scallop(256,262,140,13,12,0.6,0.96)}" fill="#5c9e42"/>
      <path d="{scallop(256,256,108,11,10,1.1,0.97)}" fill="#7cbf58"/>
      <path d="{scallop(256,250,72,9,8,0.3)}" fill="#a9dc7f"/>
      <g stroke="#e9f7d6" stroke-width="7" stroke-linecap="round" fill="none" opacity=".75">
        <path d="M256 250 Q256 200 256 150"/>
        <path d="M256 245 Q214 228 184 196"/>
        <path d="M256 245 Q298 228 328 196"/>
        <path d="M256 210 Q232 196 216 170"/>
        <path d="M256 210 Q280 196 296 170"/>
      </g>
      <circle cx="214" cy="282" r="13" fill="#3b2f22"/>
      <circle cx="298" cy="282" r="13" fill="#3b2f22"/>
      <circle cx="218" cy="277" r="4.5" fill="#fff"/>
      <circle cx="302" cy="277" r="4.5" fill="#fff"/>
      <ellipse cx="192" cy="312" rx="16" ry="9" fill="#f2a08a" opacity=".8"/>
      <ellipse cx="320" cy="312" rx="16" ry="9" fill="#f2a08a" opacity=".8"/>
      <path d="M232 312 Q256 340 280 312" stroke="#3b2f22" stroke-width="9" stroke-linecap="round" fill="none"/>
    </g>
  </g>'''
    bites="".join(f'<circle cx="{256+(x-256)*s:.1f}" cy="{256+(y-256)*s:.1f}" r="{r*s:.1f}" fill="url(#bg)"/>' for x,y,r in [(374,138,40),(410,190,36),(326,100,34)])
    bgrect='<rect width="512" height="512" fill="url(#bg)"/>' if bg else ''
    # bite = cream circles off the top-right edge, in content coords
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <radialGradient id="bg" gradientUnits="userSpaceOnUse" cx="256" cy="205" r="384">
      <stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f6e7cc"/>
    </radialGradient>
    <mask id="bite" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
      <rect width="512" height="512" fill="#fff"/>
      <circle cx="374" cy="138" r="40" fill="#000"/>
      <circle cx="410" cy="190" r="36" fill="#000"/>
      <circle cx="326" cy="100" r="34" fill="#000"/>
    </mask>
  </defs>
  {bgrect}{head}
  {bites}
</svg>'''
open("icon.svg","w").write(svg())
open("icon-maskable.svg","w").write(svg(pad=0.2))
for name,src,size in [("apple-icon.png","icon.svg",180),("icon-192.png","icon.svg",192),("icon-512.png","icon.svg",512),("icon-maskable-512.png","icon-maskable.svg",512),("icon-32.png","icon.svg",32),("preview.png","icon.svg",512)]:
    cairosvg.svg2png(url=src, write_to=name, output_width=size, output_height=size)
