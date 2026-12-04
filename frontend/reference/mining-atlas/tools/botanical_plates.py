"""Draw deterministic botanical stamps for the five Atlas field plates (Pillow)."""
from math import cos, pi, sin
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[3] / "src/atlas/terrain/geographic/botany"
TILE = 160
# Dark branch, shadow wash, middle wash, sunlit tips.
INKS = {
    "fujian": ("#384b3a", "#425b42", "#627954", "#89946a"),
    "andes": ("#263f3b", "#35554b", "#4b6858", "#788b73"),
    "miombo": ("#544a35", "#6b7046", "#85864f", "#a4a06a"),
    "bor": ("#534a3d", "#686b53", "#828569", "#a6a387"),
    "timok": ("#514b38", "#6d7052", "#8b8a62", "#aaaa7e"),
}


def daub(draw, rng, x, y, rx, ry, color):
    margin = [rng.uniform(.71, 1.13) for _ in range(13)]
    draw.polygon([(x + rx*cos(i*2*pi/13)*edge, y + ry*sin(i*2*pi/13)*edge)
                  for i, edge in enumerate(margin)], fill=color)


def tree(draw, rng, key, x, foot, height):
    branch, shade, mid, lit = INKS[key]
    open_wood = key == "miombo"
    humid = key in ("fujian", "andes")
    slender = key == "fujian" and rng.random() < .59
    width = height * (.65 if open_wood else .21 if slender else .45)
    crown_base = .65 if open_wood else .24 if humid else .44
    fork_x = x + rng.uniform(-.09,.09)*height
    fork_y = foot - height * (.40 if open_wood else .22)
    draw.polygon([(x-height*.018,foot), (fork_x-1,fork_y), (fork_x+1,fork_y),
                  (x+height*.018,foot)], fill=branch)
    clumps = []
    for i in range(18):
        # Build each bough up from a fork. Exposed stems are longer in open woodland.
        level = (i+rng.random())/18
        crown_y = foot-height*(crown_base+(1-crown_base)*level)
        radius = width*((1-level)**.58 if slender else (.40+.60*sin(pi*level)**.58))
        reach = radius*rng.uniform(.36,1.)*(-1 if i%2 else 1)
        tip_x = fork_x+reach
        elbow = (fork_x+.47*reach, crown_y+height*rng.uniform(.05,.15))
        draw.line([(fork_x,fork_y),elbow,(tip_x,crown_y)],fill=branch,width=max(1,round(height*.012)))
        clumps.append((tip_x,crown_y,height*rng.uniform(.072,.16)*(.70 if slender else 1.)))
    for tx, ty, r in sorted(clumps, key=lambda cluster: cluster[1]):
        ry=r*(.46 if open_wood else .80 if slender else .68)
        for _ in range(14):
            a=rng.uniform(0,2*pi)
            dx,dy=cos(a)*r*rng.random(),sin(a)*ry*rng.random()
            size=r*rng.uniform(.28,.64)
            tint=shade if dx+dy>0 else mid
            daub(draw,rng,tx+dx,ty+dy,size,size*.75,tint)
        for _ in range(8):
            px=tx+r*rng.uniform(-.98,.32)
            py=ty+ry*rng.uniform(-1.03,.22)
            daub(draw,rng,px,py,r*rng.uniform(.13,.31),ry*rng.uniform(.12,.32),lit)


def grasses(draw, rng):
    for _ in range(120):
        x,y=rng.uniform(48,192),rng.uniform(173,194)
        h=rng.uniform(5,29)
        draw.line([(x,y),(x-.14*h,y-.67*h),(x-.36*h,y-h)],
                  fill=rng.choice(["#85794e","#9e925e","#bcb17a"]),width=rng.choice([1,2]))


def sheet(key):
    plate=Image.new("RGBA",(TILE*4,TILE))
    for variant in range(4):
        rng=Random(key+str(variant))
        study=Image.new("RGBA",(248,240))
        draw=ImageDraw.Draw(study)
        if key=="miombo" and variant==3:
            grasses(draw,rng)
        else:
            n=1 if key=="miombo" else rng.randint(5,8) if key=="andes" else rng.randint(2,5)
            trees=[(123 if n==1 else rng.uniform(54,194),rng.uniform(173,195),
                    rng.uniform(85,142)) for _ in range(n)]
            for x,y,h in sorted(trees,key=lambda pos:pos[1]):
                tree(draw,rng,key,x,y,h)
                if key in ("fujian","andes"):
                    tree(draw,rng,key,x+rng.uniform(-14,14),y+2,h*rng.uniform(.22,.43))
        art=study.crop(study.getbbox())
        # Leave gutters between variants for linear filtering and mipmaps.
        art.thumbnail((TILE-14, 39 if key=="miombo" and variant==3 else TILE-14),Image.Resampling.LANCZOS)
        plate.paste(art,(variant*TILE+(TILE-art.width)//2,TILE-4-art.height))
    plate.quantize(colors=64,method=Image.Quantize.FASTOCTREE).save(OUT/(key+".png"),optimize=True)


if __name__=="__main__":
    for study_name in INKS:
        sheet(study_name)
