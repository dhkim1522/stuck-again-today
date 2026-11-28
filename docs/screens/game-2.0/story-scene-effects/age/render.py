"""Render the chapter keepsakes at game pixel scale. Run with uv run --with pillow python render.py."""
from pathlib import Path
from functools import lru_cache
from math import sin, cos, pi
from random import Random
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

OUT = Path(__file__).resolve().parent
SCENES = OUT.parents[4] / "src/assets/redesign/scenes"
SIZE = (195, 422)
SANS = "/System/Library/Fonts/AppleSDGothicNeo.ttc"
SERIF = "/System/Library/Fonts/Supplemental/Georgia.ttf"
MONO = "/System/Library/Fonts/Supplemental/Courier New.ttf"

@lru_cache(None)
def font(size, face):
    return ImageFont.truetype(face, size)

def label(d, xy, s, size, color, face=SANS):
    d.text(xy, s, font=font(size, face), fill=color, anchor="lt")

def source(name, crop=None):
    im = Image.open(SCENES / (name + ".png")).convert("RGB")
    return im.crop(crop).resize(SIZE, Image.Resampling.LANCZOS) if crop else im.resize(SIZE, Image.Resampling.LANCZOS)

def cast(im, obj, xy, angle=0, offset=(4,7)):
    obj = obj.rotate(angle, Image.Resampling.NEAREST, expand=True)
    shadow = Image.new("L", SIZE)
    shadow.paste(obj.getchannel("A"), (xy[0]+offset[0], xy[1]+offset[1]))
    im.paste("#292230", (0,0,*SIZE), shadow.filter(ImageFilter.GaussianBlur(2)).point(lambda v: v*0.48))
    im.paste(obj, xy, obj)

def board(scene="homeNight", horizon=148, morning=False):
    im = source(scene)
    top = im.crop((0,28,195,187)).resize((195,horizon))
    im.paste(top, (0,0))
    texture = Image.open(SCENES/"homeNight.png").convert("RGB").crop((24,653,344,726))
    texture = texture.resize((195,422-horizon),Image.Resampling.BILINEAR)
    texture = Image.blend(texture, Image.new("RGB",texture.size,"#b8a181" if morning else "#40303b"), 0.40)
    im.paste(texture,(0,horizon))
    d = ImageDraw.Draw(im, "RGBA")
    d.line((0,horizon,195,horizon),fill=(244,200,147,145),width=2)
    rng=Random(92)
    for _ in range(470):
        x=rng.randrange(-14,195)
        y=rng.randrange(horizon+3,422)
        d.line((x,y,x+rng.randrange(2,16),y),fill=(76,43,46,rng.randrange(10,33)))
    return im

def alley(t):
    im=source("dayAlley",(0,55,307,719))
    d=ImageDraw.Draw(im)
    # Blackened iron bracket bolted into the edge of the storefront.
    d.polygon([(0,74),(81,83),(81,88),(0,82)],fill="#31373a")
    d.line((0,77,76,85),fill="#a89b82",width=2)
    d.line((0,97,42,83),fill="#444b48",width=3)
    obj=Image.new("RGBA",(78,58))
    a=ImageDraw.Draw(obj)
    for x in (10,63):
        a.line((x,0,x,13),fill="#45463e",width=2)
        a.ellipse((x-2,8,x+2,14),outline="#b29974")
    a.rounded_rectangle((1,12,76,56),radius=3,fill="#44483e",outline="#262f33",width=2)
    a.rectangle((3,14,73,52),fill="#224f50",outline="#c6aa73",width=1)
    a.rectangle((6,17,70,49),outline="#55756b")
    a.line((12,24,30,24),fill="#a39068")
    a.line((46,24,64,24),fill="#a39068")
    a.polygon([(34,24),(38,20),(42,24),(38,27)],fill="#ebc37c")
    label(a,(11,29),"골목 다방",14,"#f3dcaa")
    cast(im,obj,(2,81),angle=round(sin(t)*1.8),offset=(2,3))
    return im

def calendar(t):
    im=board(horizon=58)
    obj=Image.new("RGBA",(143,151))
    d=ImageDraw.Draw(obj)
    d.polygon([(11,5),(133,5),(141,148),(0,148)],fill="#744839")
    d.rectangle((5,9,137,144),fill="#ab9278")
    d.rectangle((4,8,135,141),fill="#e7d7b6")
    d.rectangle((5,8,135,28),fill="#94543f")
    label(d,(14,38),"약속",15,"#675349")
    d.line((15,59,125,59),fill="#ad9a7f")
    for x,y in [(9,32),(123,36),(17,123),(20,117),(116,99),(110,130)]:
        d.line((x,y,x+2,y),fill="#d7c6a7")
    for i in range(9):
        x=15+i*13
        d.ellipse((x,3,x+4,13),outline="#423c39",width=2)
        d.line((x+1,4,x+1,8),fill="#d4bda0")
    for row in range(5):
        for col in range(7):
            day=row*7+col-2
            if 1<=day<=31:
                label(d,(14+col*16,67+row*13),str(day),7,"#a26758" if col==0 else "#786f60",MONO)
    d.arc((91,87,109,102),9,351,fill="#a45143",width=2)
    d.line((99,87,107,88),fill="#a45143")
    fold=round(3+sin(t)*2)
    d.polygon([(134,130-fold),(134,141),(124-fold,141)],fill="#c8b390")
    d.line((124-fold,141,134,130-fold),fill="#a9987f")
    cast(im,obj,(24,40),angle=-5,offset=(6,9))
    return im

def output(name, painter):
    frames=[painter(i*2*pi/12).convert("RGB") for i in range(12)]
    frames[0].save(OUT/(name+".png"),optimize=True)
    frames[0].save(OUT/(name+".webp"),save_all=True,append_images=frames[1:],duration=360,loop=1 if name=="pen" else 0,lossless=True,method=4)

def phone(t):
    im=board(horizon=109)
    obj=Image.new("RGBA",(86,163))
    d=ImageDraw.Draw(obj)
    d.rounded_rectangle((1,1,84,161),10,fill="#252d37",outline="#19202a",width=2)
    d.rounded_rectangle((2,1,82,158),9,outline="#a99d8d",width=2)
    d.rounded_rectangle((5,5,79,153),7,fill="#314d55")
    d.rectangle((6,27,78,141),fill="#d6d9c7")
    d.rounded_rectangle((31,6,52,9),2,fill="#232b32")
    label(d,(13,15),"안부",9,"#fff0d3")
    d.ellipse((12,38,24,50),fill="#788c77")
    d.ellipse((16,40,20,44),fill="#d8d5b7")
    d.pieslice((14,44,22,53),180,360,fill="#d8d5b7")
    d.rounded_rectangle((26,38,66,52),3,fill="#f5eed9")
    label(d,(30,42),"잘 지내?",8,"#404c4c")
    d.rounded_rectangle((20,69,72,85),3,fill="#b1c9af")
    label(d,(24,74),"잘 지내고 있어",7,"#324c4c")
    d.rounded_rectangle((11,118,73,132),5,fill="#f6efdb")
    label(d,(16,122),"오늘은 어때?",8,"#465358")
    if sin(t)>=0: d.line((60,121,60,129),fill="#637c77")
    d.line((33,148,49,148),fill="#bdc1ad")
    cast(im,obj,(48,125),angle=-9)
    return im

def mug(im,x,y,hot=False,t=0):
    d=ImageDraw.Draw(im)
    shadow=(x-41,y+44,x+37,y+58)
    d.ellipse(shadow,fill="#645048" if hot else "#575052")
    # The handle is hollow so reflected counter light shows through it.
    d.arc((x+25,y+1,x+50,y+36),246,104,fill="#525d5d",width=8)
    d.arc((x+26,y+1,x+49,y+34),250,100,fill="#c4c4ac",width=4)
    body=[(x-37,y),(x+34,y),(x+30,y+35),(x+22,y+47),(x+10,y+50),(x-14,y+50),(x-27,y+43),(x-33,y+31)]
    d.polygon(body,fill="#85958f")
    d.polygon([(x-36,y),(x-22,y+3),(x-18,y+35),(x-12,y+48),(x-26,y+42),(x-33,y+29)],fill="#607979")
    d.polygon([(x-19,y+2),(x+29,y+2),(x+25,y+33),(x+16,y+45),(x-11,y+47),(x-17,y+35)],fill="#c1c7aa")
    d.polygon([(x+3,y+3),(x+24,y+1),(x+20,y+29),(x+12,y+39),(x+6,y+38)],fill="#d0d1af")
    d.ellipse((x-37,y-11,x+34,y+11),fill="#e4ddbd",outline="#798e88")
    inner=(x-32,y-7,x+29,y+7)
    d.ellipse(inner,fill="#715849" if hot else "#748380")
    d.pieslice((x-32,y-5,x+28,y+7),180,360,fill="#a08058" if hot else "#899993")
    d.arc((x-30,y-6,x+27,y+7),4,138,fill="#e9dfb7")
    if hot:
        # The leaves travel inside the far rim. Their silhouettes open slowly.
        for dx,dy,phase in [(-11,1,0),(4,-2,2),(13,2,4)]:
            cx=x+dx+round(2.8*sin(t+phase))
            cy=y+dy+round(cos(t+phase))
            spread=round(2+sin(t+phase))
            d.polygon([(cx-spread,cy+1),(cx-1,cy-1),(cx+spread+1,cy-2),(cx+1,cy+1)],fill="#4a5037")
            d.point((cx+1,cy-1),fill="#859058")
        swell=round(2+sin(t)*2)
        d.arc((x-22-swell,y-4,x+22+swell,y+5),20,120,fill="#c9a979")
        d.arc((x-18-swell,y-5,x+18+swell,y+3),185,257,fill="#b49769")
        steam=ImageDraw.Draw(im,"RGBA")
        for k in range(2):
            points=[]
            for j in range(23):
                bend=sin(j*.20+t+k)*2.8
                points.append((x-8+k*15+bend,y-10-j))
            steam.line(points,fill=(250,233,197,125-k*25),width=1)
    else:
        for dx,dy in [(4,22),(15,16),(-13,32)]:
            d.ellipse((x+dx,y+dy,x+dx+2,y+dy+3),fill="#a2b0a6")
            d.point((x+dx,y+dy),fill="#e0e5c9")

def cup(t):
    im=board("nightRain",112)
    # Brushed metal draining board beside a sink.
    d=ImageDraw.Draw(im)
    for y in range(112,422):
        light=round(23*(1-y/422))
        d.line((0,y,195,y),fill=(111+light,123+light,124+light))
    d.polygon([(0,153),(23,151),(0,314)],fill="#4a6165")
    d.line((23,151,0,315),fill="#b2bcaf",width=3)
    rng=Random(73)
    for _ in range(960):
        x,y=rng.randrange(195),rng.randrange(114,422)
        d.line((x,y,x+rng.randrange(1,10),y),fill=rng.choice(["#83908c","#88948e","#7a8886"]))
    for x in range(32,230,23):
        d.line((x,155,x-31,390),fill="#6f8181",width=2)
        d.line((x+2,155,x-29,390),fill="#9aa7a0")
    for x,y,s in [(47,215,6),(129,244,8),(102,264,4),(151,206,3),(69,253,2)]:
        d.ellipse((x,y,x+s,y+s//2),fill="#738789",outline="#a7b7ac")
    mug(im,96,150,False,t)
    if sin(t)>0.3: d.line((110,166,112,166),fill="#efe9cf")
    return im

def window(t,wide=False):
    im=source("dayAlley",(0,30,290,658))
    im=Image.blend(im,Image.new("RGB",SIZE,"#f3ddaa"),0.16)
    d=ImageDraw.Draw(im)
    for x in (17,150):
        d.rectangle((x,0,x+4,239),fill="#79644e")
        d.line((x,0,x,239),fill="#dec697",width=2)
    d.rectangle((0,82,194,87),fill="#8b7960")
    d.line((0,83,195,83),fill="#e2ce9e",width=2)
    d.rectangle((0,239,195,249),fill="#927453")
    d.line((0,240,195,240),fill="#fae2ad",width=3)
    # Translucent woven folds against sharp mullions and distant buildings.
    layer=Image.new("RGBA",SIZE)
    c=ImageDraw.Draw(layer)
    width=35 if wide else 71
    for idx in range(2):
        edge=[]
        for y in range(0,239):
            taper= .48+.52*cos(y/260*pi/2)
            x=round(width*taper+8*sin(y/54+t)*y/235)
            edge.append(x if idx==0 else 195-x)
        outer=0 if idx==0 else 194
        c.polygon([(outer,0)]+[(x,y) for y,x in enumerate(edge)]+[(outer,238)],fill=(248,231,192,207))
        for fold in [.16,.24,.43,.52,.72,.83,.98]:
            p=[(round(outer+(x-outer)*fold),y) for y,x in enumerate(edge)]
            c.line(p,fill=(143,133,121,118) if fold in [.16,.43,.72] else (255,245,213,213),width=2)
        for y in range(8,238,13):
            c.line((outer,y,edge[y],y),fill=(185,169,142,55))
    im.paste(layer,(0,0),layer)
    return im

def curtain(t):
    im=window(t)
    base=board("wakeMorning",249,True)
    im.paste(base.crop((0,249,195,422)),(0,249))
    d=ImageDraw.Draw(im)
    # Ceramic vase and two early-spring branches.
    d.ellipse((57,266,98,274),fill="#78664e")
    d.polygon([(69,232),(80,232),(81,240),(88,245),(87,264),(81,269),(66,268),(61,260),(63,247),(69,240)],fill="#b59b7c")
    d.polygon([(72,235),(78,235),(78,242),(84,248),(82,264),(74,267),(70,261)],fill="#d6bd94")
    rng=Random(13)
    for route in [[(74,233),(73,216),(65,200),(60,182),(48,159)],[(74,233),(83,208),(93,191),(98,169)]]:
        d.line(route,fill="#69593e",width=2)
        for x,y in route[1:]:
            for _ in range(4):
                a=x+rng.randint(-7,6); b=y+rng.randint(-4,4)
                d.line((x,y,a,b),fill="#7b6849")
                d.ellipse((a-2,b-2,a+2,b),fill=rng.choice(["#efd6c4","#f8e7ca","#c89786"]))
    return im

def fountain_pen(im,xy,angle):
    obj=Image.new("RGBA",(11,103))
    d=ImageDraw.Draw(obj)
    d.rounded_rectangle((1,1,9,91),3,fill="#243338",outline="#16292d")
    d.line((3,4,3,87),fill="#6b8580",width=2)
    d.line((8,7,8,42),fill="#b19763")
    d.line((7,9,7,36),fill="#edd7a0")
    for y in [3,44,46,81]:
        d.line((2,y,8,y),fill="#bba075")
    d.polygon([(2,89),(8,89),(6,96),(5,101),(3,96)],fill="#c3ac79")
    d.line((5,92,5,100),fill="#5e5a4d")
    cast(im,obj,xy,angle,offset=(2,3))

def ledger(t):
    im=board("dayOffice",52,True)
    obj=Image.new("RGBA",(145,151))
    d=ImageDraw.Draw(obj)
    d.rectangle((0,2,143,149),fill="#7f806d")
    d.rectangle((3,1,140,145),fill="#d8c7a1")
    d.rectangle((7,0,139,142),fill="#e8dabb")
    label(d,(15,13),"검산표",15,"#4b605c")
    d.line((16,34,129,34),fill="#687c70",width=2)
    for x in [16,36,81,128]:
        d.line((x,43,x,129),fill="#a3a494")
    for j in range(9):
        y=43+j*10
        d.line((16,y,128,y),fill="#afad97")
        if 0<j<8:
            label(d,(43,y-7),str(820+173*j),7,"#797966",MONO)
            if j<6 or (j==6 and sin(t)>0):
                d.line([(23,y-5),(25,y-3),(30,y-8)],fill="#6b7865")
    cast(im,obj,(21,35),angle=-4)
    fountain_pen(im,(107,75),-35)
    return im

def pen(t):
    im=board("dayOffice",103,True)
    obj=Image.new("RGBA",(143,105))
    d=ImageDraw.Draw(obj)
    d.rounded_rectangle((1,1,141,103),7,fill="#533e39",outline="#302e30",width=2)
    d.rounded_rectangle((6,5,136,97),6,outline="#98755b")
    d.polygon([(5,17),(73,47),(137,17),(137,12),(8,12)],fill="#6c5145")
    d.line([(6,17),(73,48),(138,17)],fill="#ac8766")
    for x in range(12,133,5):
        d.line((x,94,x+2,94),fill="#926f55")
    d.rounded_rectangle((62,40,86,62),3,fill="#403d38",outline="#b59b68")
    d.rounded_rectangle((68,46,79,56),2,fill="#88754f")
    cast(im,obj,(25,116),angle=6)
    # A final nudge across the leather, then the pen comes to rest.
    progress=min(1,t/(pi*.85))
    ease=1-(1-progress)**2
    fountain_pen(im,(64+round(ease*5),111+round(ease*7)),-56+round(ease*9))
    if .3<progress<.85:
        ImageDraw.Draw(im).line((101+round(ease*5),140,103+round(ease*5),139),fill="#f2d8a2")
    return im

def tea(t):
    im=window(t,True)
    im.paste(im.crop((0,0,195,249)).resize((195,283)),(0,0))
    wood=board("wakeMorning",283,True)
    im.paste(wood.crop((0,283,195,422)),(0,283))
    light=ImageDraw.Draw(im,"RGBA")
    light.polygon([(0,311),(45,284),(154,284),(0,374)],fill=(255,230,183,56))
    light.polygon([(0,377),(165,284),(178,284),(0,384)],fill=(245,216,168,52))
    d=ImageDraw.Draw(im)
    d.ellipse((36,343,138,376),fill="#947754")
    d.ellipse((31,338,134,370),fill="#d5c4a0",outline="#ab9c81",width=2)
    d.ellipse((43,345,122,364),outline="#b6a382",width=2)
    mug(im,84,304,True,t)
    return im

if __name__=="__main__":
    for name in sys.argv[1:] or ["alley","calendar","phone","cup","curtain","ledger","pen","tea"]:
        output(name, globals()[name])
