"""Render first-person chronicle shots with uv run --with pillow python render.py."""
from pathlib import Path
from math import pi, sin, cos
from random import Random
from tempfile import TemporaryDirectory
from subprocess import run
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent
ROOT = next(p for p in OUT.parents if (p / 'src/assets').is_dir())
W, H = 195, 422
NEAREST = Image.Resampling.NEAREST


def scene(name):
    return Image.open(ROOT / 'src/assets/redesign/scenes' / (name+'.png')).convert('RGB').resize((W,H), Image.Resampling.BOX)


def companion(t, profile=False, day=False):
    """Bust of the other person. Portrait is drawn on a separate native pixel grid."""
    im=Image.new('RGBA',(82,108))
    d=ImageDraw.Draw(im)
    p=d.polygon
    def l(points, color, width=1): d.line(points,fill=color,width=width)
    hair='#392e39'; mid='#51404a'; glint='#735554'; skin='#d79b7e'; glow='#ebba96'; chin='#b57969'
    coat,fold,edge=('#8d6773','#694f62','#ac8285') if day else ('#966b59','#715350','#ba8f6f')
    # Hair, neck and draped collar.
    p([(23,14),(30,6),(40,3),(52,6),(59,13),(62,28),(59,37),(64,52),(58,60),(21,56),(17,43),(21,31)],hair)
    p([(34,39),(49,38),(49,52),(55,56),(44,69),(32,57),(35,51)],chin)
    p([(37,44),(47,44),(47,54),(42,59),(35,54)],skin)
    p([(22,52),(33,51),(42,59),(49,53),(56,52),(69,58),(74,72),(79,107),(4,107),(9,76),(14,59)],fold)
    p([(22,54),(32,52),(42,61),(51,53),(63,56),(70,62),(74,90),(69,107),(12,107),(12,77),(17,59)],coat)
    p([(33,53),(42,60),(50,54),(47,79),(42,88),(36,70)],'#d8c2a6')
    p([(30,52),(34,52),(42,86),(26,65),(30,62),(26,60)],edge)
    p([(50,52),(57,54),(57,60),(51,62),(55,66),(42,86)],fold)
    l([(19,66),(16,77),(15,92)],edge)
    l([(61,68),(65,78),(65,90)],fold,2)
    l([(44,87),(43,104)],fold)
    for y in (89,99): d.rectangle((46,y,47,y+1),fill='#55474a')
    # Profile looks back toward the player, or full face looking across the table.
    if profile:
        p([(27,16),(47,13),(55,19),(53,30),(49,35),(44,44),(36,46),(27,42),(25,37),(26,33),(20,31),(25,25)],skin)
        p([(27,18),(40,17),(38,25),(32,30),(30,36),(26,35),(26,32),(21,31),(26,24)],glow)
        l([(25,26),(28,25),(31,25)],mid)
        if t!=5: l([(25,28),(28,28)],hair)
        l([(26,37),(30,37)],'#9a635e')
        p([(24,19),(26,12),(34,7),(45,6),(54,11),(58,18),(59,34),(55,44),(58,54),(51,52),(48,46),(49,30),(45,26),(43,20),(38,17),(32,19),(26,21)],hair)
        p([(43,23),(47,24),(47,29),(44,31),(42,28)],skin)
        l([(45,30),(45,33)],'#e0be80')
    else:
        p([(25,17),(34,12),(46,12),(54,17),(54,29),(51,36),(47,42),(42,45),(36,44),(29,39),(26,33)],skin)
        p([(29,20),(38,16),(47,16),(52,19),(51,31),(48,37),(43,41),(37,41),(32,37),(30,32)],glow)
        for x in (30,44):
            l([(x,26),(x+2,25),(x+5,26)],'#75524e')
            l([(x,29),(x+3,29)],mid)
            if t!=5: d.point((x+2,30),fill=hair)
        l([(40,30),(39,33),(41,34)],skin)
        l([(36,37),(39,38),(44,37)],'#a26360')
        p([(23,18),(26,11),(35,7),(47,7),(53,11),(56,16),(56,28),(53,31),(51,23),(46,18),(43,15),(38,19),(31,21),(27,25),(26,35),(24,45),(26,53),(21,54),(20,40)],hair)
    for x,y in [(25,16),(28,12),(33,9),(39,8),(48,9),(53,13),(55,17),(57,31),(23,40),(52,42)]:
        l([(x,y),(x+2,y-2)],mid)
    l([(30,12),(35,10),(38,10)],glint)
    return im


def overlay(im,s,x,y,scale):
    s=s.resize((round(s.width*scale),round(s.height*scale)),NEAREST)
    im.paste(s,(x,y),s)


def cup(d,x,y,s):
    d.ellipse((x-11*s,y+4*s,x+12*s,y+8*s),fill='#796156')
    d.ellipse((x-10*s,y+3*s,x+11*s,y+6*s),fill='#dbc8a9')
    d.ellipse((x+4*s,y-4*s,x+10*s,y+2*s),outline='#cfb696',width=2*s)
    d.polygon([(x-7*s,y-5*s),(x+6*s,y-5*s),(x+5*s,y+3*s),(x+2*s,y+5*s),(x-4*s,y+4*s)],fill='#e1ceb1')
    d.ellipse((x-7*s,y-7*s,x+6*s,y-3*s),fill='#f0dfc1')
    d.ellipse((x-5*s,y-6*s,x+4*s,y-4*s),fill='#674637')


def cafe(i):
    im=scene('dayAlley')
    im=Image.blend(im,Image.new('RGB',im.size,'#edd3aa'),.18)
    d=ImageDraw.Draw(im)
    for x in (9,147,186):
        d.rectangle((x,0,x+5,221),fill='#514044'); d.line((x+5,0,x+5,221),fill='#c59e76')
    for y in (52,168,209):
        d.rectangle((0,y,194,y+4),fill='#69504b');d.line((0,y+4,194,y+4),fill='#bc9978')
    for x,y in ((34,70),(155,42)):
        d.line((x,0,x,y),fill='#584550')
        d.polygon([(x-4,y),(x+3,y),(x+11,y+8),(x-12,y+8)],fill='#574750')
        d.line((x-11,y+9,x+11,y+9),fill='#ffe3aa',width=2)
    d.rectangle((0,216,194,271),fill='#7f6258')
    for y in (220,239,255):d.line((0,y,194,y),fill='#69544e')
    overlay(im,companion(i),37,121,1.45)
    d.polygon([(-16,251),(201,251),(202,427),(-9,427)],fill='#a98468')
    rng=Random(3)
    for _ in range(980):
        x,y=rng.randrange(195),rng.randrange(251,422)
        d.line((x,y,x+rng.randint(2,13),y),fill=rng.choice(['#a17d65','#b38d6d','#a78167']))
    for y in (259,289,332,394):d.line((0,y,194,y+4),fill='#8b695a')
    k=round(2*sin(i*2*pi/12))
    # An elbow on the far side of the table, fingertips resting by the cup.
    d.line([(130,218),(146,242),(121,249+k)],fill='#73554f',width=12)
    d.line([(130,216),(143,240),(121,246+k)],fill='#a57c62',width=9)
    d.line([(122,247+k),(116,248+k),(112,247+k)],fill='#e2ac8a',width=5)
    cup(d,100,247,1);cup(d,50,303,2)
    return im


def walk(i,day=False):
    im=scene('dayAlley' if day else 'nightClear')
    offset=round(2*sin(i*2*pi/12))
    body=Image.new('RGBA',(82,208))
    d=ImageDraw.Draw(body)
    cloth,shade=('#8d6773','#694f62') if day else ('#966b59','#715350')
    d.polygon([(8,95),(69,95),(72,134),(77,165),(37,168),(13,161),(2,159)],fill=shade)
    d.polygon([(10,99),(46,99),(40,137),(37,163),(8,156)],fill=cloth)
    d.polygon([(14,160),(67,165),(74,208),(15,208)],fill='#444251')
    d.line([(25,171),(23,204)],fill='#5e5360',width=3)
    body.paste(companion(i,True,day),(0,0),companion(i,True,day))
    overlay(im,body,100+offset,118+abs(offset),1.65)
    return im


def phone(i,invitation):
    im=scene('homeNight' if invitation else 'nightRain')
    obj=Image.new('RGBA',(100,226))
    d=ImageDraw.Draw(obj)
    # One hand holding a lit phone, with the sleeve continuing through the frame.
    d.polygon([(42,105),(56,97),(71,102),(79,85),(82,83),(86,85),(85,113),(79,132),(69,146),(76,166),(52,175),(41,146),(28,131),(20,111),(11,96),(11,89),(14,85),(18,86),(26,98)],fill='#b88270')
    d.polygon([(13,90),(16,87),(22,94),(36,111),(49,118),(66,112),(72,124),(61,142),(47,145),(32,128),(22,109)],fill='#dca789')
    d.polygon([(42,145),(65,137),(74,146),(87,186),(99,226),(49,226),(41,175),(36,152)],fill='#495463')
    d.line([(38,154),(69,142)],fill='#839094',width=3)
    d.line([(46,158),(52,189),(55,225)],fill='#596775',width=3)
    d.rounded_rectangle((23,12,77,112),radius=5,fill='#272932',outline='#5b5962',width=2)
    d.rounded_rectangle((26,17,74,106),radius=3,fill='#435263' if invitation else '#394455')
    d.rounded_rectangle((42,15,59,18),radius=1,fill='#252733')
    # Message threads use sender alignment and subtle pixels, without simulated readable words.
    for j,(x,y,w) in enumerate(((29,37,30),(40,54,30),(29,71,34))):
        c='#dbcfaf' if j!=1 else '#8db8ae'
        d.rounded_rectangle((x,y,x+w,y+10),radius=2,fill=c)
        d.line((x+4,y+4,x+w-6,y+4),fill='#a69f8c' if j!=1 else '#5f8d89')
        d.line((x+4,y+7,x+w//2,y+7),fill='#b8af98' if j!=1 else '#719f96')
    for j in range(3):
        d.rectangle((31+j*4,89,32+j*4,90),fill='#f2d09d' if j==i//4 else '#71808a')
    d.line((43,102,58,102),fill='#9ea4a3')
    d.polygon([(76,78),(80,74),(83,75),(83,85),(79,97),(76,101),(73,99),(73,92)],fill='#e0aa89')
    d.line([(79,78),(80,77),(81,78),(79,84)],fill='#eec1a2',width=2)
    origin=(45,187) if invitation else (88,199)
    overlay(im,obj,origin[0],origin[1]+round(sin(i*2*pi/12)),1.12)
    return im


def separate(i):
    im=scene('nightClear')
    s=Image.new('RGBA',(34,75));d=ImageDraw.Draw(s)
    # The far-side shoulder carries the same warm coat as the companion at the café.
    stride=round(3*sin(i*2*pi/12))
    for x,dy in ((13,stride),(20,-stride)):
        d.line([(x,45),(x+dy,58),(x+dy,70-abs(dy))],fill='#494452',width=4)
        d.line([(x+dy-1,71-abs(dy)),(x+dy+3,71-abs(dy))],fill='#39343c',width=3)
    d.polygon([(9,21),(21,19),(26,24),(26,37),(29,49),(11,51),(6,48),(9,35),(6,27)],fill='#886557')
    d.line([(24,25),(25,32),(29,38+stride)],fill='#b38a6e',width=3)
    d.line([(9,26),(7,34),(4,39-stride)],fill='#715250',width=4)
    d.polygon([(8,18),(8,11),(10,5),(15,3),(20,4),(23,7),(23,15),(25,20),(24,24),(18,23),(12,24),(8,22)],fill='#39303a')
    d.line([(10,10),(13,6),(18,6)],fill='#624b4d')
    progress=i/11
    scale=.90-.23*progress
    x=94+round(7*progress); y=312-round(21*progress)
    ImageDraw.Draw(im).ellipse((x-6,y-2,x+7,y+1),fill='#393947')
    overlay(im,s,x-round(17*scale),y-round(72*scale),scale)
    return im


def weekend(i):
    im=walk(i,True)
    d=ImageDraw.Draw(im)
    # A warm paper bakery bag swings from the companion's wrist.
    swing=round(2*cos(i*2*pi/12))
    d.line([(133,247),(123,270),(111+swing,278)],fill='#795964',width=9)
    d.line([(132,246),(122,268),(110+swing,274)],fill='#a1787f',width=6)
    x=105+swing
    d.line([(x+3,292),(x+5,277),(x+11,276),(x+14,292)],fill='#937255',width=2)
    d.line([(x+9,274),(x+5,276)],fill='#e4b193',width=4)
    d.polygon([(x,288),(x+17,288),(x+21,315),(x-2,316)],fill='#bd9266')
    d.polygon([(x,288),(x+5,290),(x+5,315),(x-2,316)],fill='#9d755b')
    d.line([(x+6,291),(x+16,291)],fill='#d3ac7c')
    return im


def station_frames():
    # Work from the original animated scene, omitting the avatar drawing and its cast shadow.
    src=ROOT/'docs/pixel'
    with TemporaryDirectory() as stage:
        dest=Path(stage)
        for file in ['engine.js','glyphs.js','kit.js','render.cjs']:
            (dest/file).write_bytes((src/file).read_bytes())
        station='scene-station-morning.js'
        code=(src/station).read_text()
        start=code.index('    // 주인공 (뒷모습)')
        end=code.index('    // 바람에 구르는 낙엽',start)
        code=(code[:start]+'    const w = tr.wind;\n'+code[end:]).replace('[[98, 316], [111, 316], [76, 356], [58, 356]],','')
        (dest/station).write_text(code)
        frames=[]
        for i in range(12):
            output=dest/'station.png'
            run(['node',str(dest/'render.cjs'),'stationMorning',str(6.3+i*.22),'1',str(output)],check=True,capture_output=True)
            with Image.open(output) as im:
                frames.append(im.convert('RGB'))
        return frames


if __name__=='__main__':
    shots={'cafe':cafe,'walk':walk,'weekend':weekend,'separate':separate,
           'invitation':lambda i:phone(i,True),'message':lambda i:phone(i,False),'platform':None}
    for name,fn in shots.items():
        frames=[fn(i) for i in range(12)] if fn else station_frames()
        frames[0].save(OUT/(name+'.webp'),lossless=True)
        frames[0].save(OUT/(name+'-motion.webp'),save_all=True,append_images=frames[1:],
                       duration=150,loop=0,lossless=True,method=3)
