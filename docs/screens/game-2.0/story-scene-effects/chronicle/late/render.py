"""Rebuild the 45/55 chapter art with uv run --with pillow python render.py."""
from pathlib import Path
from math import sin, pi
from random import Random
from PIL import Image, ImageDraw, ImageOps

OUT = Path(__file__).resolve().parent
SRC = OUT.parents[5] / "src/assets/redesign/scenes"
SIZE = (195, 422)
NEAR = Image.Resampling.NEAREST

def scene(name):
    return Image.open(SRC / (name + ".png")).convert("RGB").resize(SIZE, Image.Resampling.LANCZOS)

def person(im, x, y, size=1, facing=1, senior=False, partner=False, rear=False, reach=0):
    # Forearm, shirt cuffs and profile share the same local coordinates.
    spr = Image.new("RGBA", (76, 133))
    d = ImageDraw.Draw(spr)
    def poly(pts, c): d.polygon(pts, fill=c)
    def line(pts, c, w=1): d.line(pts, fill=c, width=w)
    skin, lit, shade = "#c99375", "#edbc8e", "#9f6d60"
    hair, sheen = ("#53545b", "#aaa59a") if senior else ("#38313b", "#665350")
    cloth, mid, hi = ("#76534e","#a96f5a","#d39671") if partner else (
        ("#404c5b","#667181","#87949c") if senior else ("#455d63","#698780","#9ba89b"))
    # Neck below staggered jawline, slightly turned shoulders.
    poly([(18,27),(32,28),(33,39),(40,42),(36,53),(15,47),(11,40),(19,37)],shade)
    poly([(21,32),(31,31),(31,37),(36,40),(25,43),(19,39)],skin)
    poly([(13,9),(21,4),(31,4),(37,10),(38,18),(41,23),(37,24),(37,30),(33,34),(24,33),(19,28),(12,25)],skin)
    poly([(25,9),(34,9),(37,14),(37,19),(41,23),(36,23),(36,28),(32,31),(26,30),(25,24)],lit)
    poly([(10,10),(16,4),(24,1),(32,2),(38,7),(39,12),(34,11),(30,9),(28,15),(23,16),(22,22),(19,21),(19,27),(16,31),(12,27),(9,21)],hair)
    line([(11,13),(14,8),(23,4),(32,5)],sheen,2)
    line([(14,16),(16,11),(21,8)],sheen)
    if rear:
        poly([(13,10),(28,6),(36,10),(37,18),(34,24),(30,28),(19,30),(12,26)],hair)
        line([(24,27),(30,25),(34,21)],sheen)
    else:
        line([(33,18),(36,18)],hair)
        line([(34,27),(37,26)],shade)
        if senior:
            line([(25,17),(36,16),(38,18),(36,21),(33,21),(32,17)],"#585660")
    if partner:
        poly([(10,17),(18,14),(20,24),(18,34),(22,40),(12,42),(6,37),(8,28)],hair)
        line([(12,25),(10,34),(14,38)],sheen)
    poly([(16,37),(23,42),(33,38),(40,41),(44,52),(45,70),(40,78),(41,88),(9,91),(5,83),(7,60),(6,51),(10,42)],cloth)
    poly([(13,41),(21,44),(32,40),(37,43),(40,62),(35,76),(14,80),(9,77),(10,57)],mid)
    poly([(12,42),(18,40),(25,45),(30,40),(36,40),(32,46),(27,48),(25,54),(21,46)],hi)
    line([(14,51),(13,67),(10,72)],hi)
    line([(15,76),(24,74),(31,75)],cloth)
    ex,ey=(57+reach,62-reach)
    poly([(30,45),(36,43),(41,46),(45,56),(ex-4,ey-1),(ex-3,ey+4),(42,64),(38,63),(31,55)],cloth)
    poly([(32,45),(38,45),(42,52),(45,57),(ex-6,ey-1),(ex-6,ey+2),(42,61),(38,58)],mid)
    line([(35,46),(39,48),(44,57),(ex-6,ey-1)],hi)
    poly([(ex-5,ey-1),(ex-2,ey-2),(ex,ey+3),(ex-3,ey+4)],"#c1b7a4")
    poly([(ex-2,ey-2),(ex+2,ey-4),(ex+7,ey-4),(ex+10,ey-2),(ex+6,ey-1),(ex+3,ey+2),(ex,ey+3)],skin)
    line([(ex,ey-2),(ex+2,ey-3),(ex+7,ey-3)],lit)
    poly([(9,86),(28,84),(40,85),(50,91),(54,102),(45,102),(39,96),(15,97),(9,94)],"#353a46")
    # Chair seat, castor and two bent knees give each sitter a point of contact.
    poly([(6,94),(28,94),(42,92),(44,96),(32,99),(7,99)],"#443f47")
    line([(12,98),(10,124)],"#4c4142",3)
    line([(34,97),(38,120)],"#4c4142",2)
    poly([(40,94),(49,93),(54,100),(52,119),(49,125),(45,125),(46,105)],"#373c48")
    poly([(49,103),(52,102),(50,119),(47,122)],"#515462")
    poly([(45,122),(50,121),(55,125),(62,125),(63,128),(45,129),(43,127)],"#35323a")
    line([(46,128),(62,127)],"#806755")
    spr=spr.resize((round(76*size),round(133*size)),NEAR)
    if facing<0: spr=ImageOps.mirror(spr)
    im.paste(spr,(x,y),spr)

def wood(d, pts):
    d.polygon(pts,fill="#94664e")
    rng=Random(123)
    # Masked wood grain follows the receding edge.
    texture=Image.new("RGBA",SIZE)
    td=ImageDraw.Draw(texture)
    for _ in range(470):
        x,y=rng.randrange(195),rng.randrange(422)
        td.line((x,y,x+rng.randrange(2,17),y-1),fill=rng.choice(["#9e7255","#b18765","#835b4d"]))
    mask=Image.new("1",SIZE); ImageDraw.Draw(mask).polygon(pts,fill=1)
    texture.putalpha(Image.composite(texture.getchannel("A"),Image.new("L",SIZE),mask))
    return texture

def home(t, listing=False):
    im=scene("storeCounter")
    d=ImageDraw.Draw(im)
    # The shop window becomes a bench alcove and the evening street is visible outside.
    city=scene("nightClear").crop((0,59,194,258)).resize((194,158))
    im.paste(city,(0,54))
    for x in [8,108,184]:
        d.rectangle((x,54,x+4,215),fill="#453d46")
        d.line((x+5,55,x+5,214), fill="#a67c64")
    d.rectangle((0,210,194,218),fill="#674d46")
    d.rectangle((0,219,194,314),fill="#664a48")
    for y in range(227,314,12): d.line((0,y,194,y),fill="#79574e")
    # Opposite places for a conversation. The quote is viewed side by side.
    person(im,-17,147 if listing else 165,1.35,senior=True,reach=round(3*t))
    if listing:
        person(im,98,158,1.28,-1,partner=True,reach=round(t*4))
    else:
        person(im,107,157,1.35,-1,partner=True)
    pts=[(-12,250),(142,228),(214,249),(61,280)]
    d.polygon([(-9,252),(61,282),(207,254),(207,263),(61,292),(-9,264)],fill="#604638")
    tex=wood(d,pts); im.paste(tex,(0,0),tex)
    d.line([(-5,251),(61,279),(196,253)],fill="#dba87a",width=2)
    d.polygon([(57,288),(64,289),(65,365),(58,369)],fill="#594239")
    if not listing:
        # A hand rests on the near edge and moves toward the other person.
        sx=round(t*4)
        d.polygon([(12,245),(34,244),(47+sx,242),(49+sx,245),(35,249),(16,251)],fill="#586476")
        d.polygon([(45+sx,242),(53+sx,239),(58+sx,240),(56+sx,243),(48+sx,245)],fill="#e6ac82")
    if listing:
        # Laptop is seen obliquely from behind the pair on the near side of the table.
        d.polygon([(66,205),(123,199),(124,238),(67,245)],fill="#393c48")
        d.polygon([(69,208),(120,203),(121,235),(70,241)],fill="#e2d4b7")
        d.polygon([(67,245),(124,238),(135,243),(77,251)],fill="#9d9a90")
        d.rectangle((74,212,95,232),fill="#92a8b2")
        d.polygon([(74,218),(84,211),(94,217),(94,231),(74,232)],fill="#bfa482")
        for x in (77,83,89): d.rectangle((x,220,x+2,224),fill="#5e737f")
        for j in range(3):
            d.line((99,213+j*5,117,211+j*5),fill="#797b75",width=2 if j==0 else 1)
        yy=222+round(t*4); d.line((99,yy,116,yy-2),fill="#a96e4c",width=2)
    else:
        for x,y in [(53,249),(131,238)]:
            d.ellipse((x-5,y,x+7,y+3),fill="#5b4746")
            d.rounded_rectangle((x-3,y-7,x+4,y+1),2,fill="#e2c5a1")
            d.arc((x+2,y-6,x+8,y),235,90,fill="#d7b489",width=2)
            d.ellipse((x-3,y-8,x+4,y-5),fill="#805b47",outline="#efd2a7")
    return im

def door_frame(im,x,y,w,h,green):
    d=ImageDraw.Draw(im); rng=Random(x)
    border,face,light=("#453c40","#805646","#ad805f") if not green else ("#3b4145","#506c6a","#829489")
    d.rectangle((x-4,y-4,x+w+4,y+h+4),fill=border)
    d.rectangle((x,y,x+w,y+h),fill=face)
    for k in range(160):
        u=x+rng.randrange(w); v=y+rng.randrange(h)
        d.line((u,v,u,min(y+h,v+rng.randint(2,15))),fill=rng.choice([face,light]) if k%9==0 else face)
    d.line((x+2,y+2,x+w-2,y+2),fill=light,width=2)
    d.line((x+2,y+2,x+2,y+h-2),fill=light)
    if green:
        for off in [7,13]: d.rectangle((x+off,y+14+off,x+w-off,y+h-30),outline="#73847b")
    else:
        for k in range(3):
            d.rectangle((x+8,y+20+k*28,x+w-8,y+39+k*28),outline="#916851")
    d.ellipse((x+w//2,y+35,x+w//2+2,y+37),fill="#d5ac78")
    d.rounded_rectangle((x+w-13,y+h//2,x+w-7,y+h//2+16),2,fill=border)
    d.line((x+w-15,y+h//2+10,x+w-8,y+h//2+10),fill="#c2af92",width=2)
    d.rectangle((x-4,y+h+1,x+w+4,y+h+4),fill="#c4aa83")

def doors(t):
    im=scene("storeCounter")
    d=ImageDraw.Draw(im)
    for x,w,green in [(0,95,False),(100,95,True)]:
        floor=scene("storeCounter").crop((2,305,74,422)).resize((w,162))
        if green: floor=ImageOps.colorize(ImageOps.grayscale(floor),"#343842","#b5af9c")
        im.paste(floor,(x,260))
        d.rectangle((x,0,x+w,260),fill="#b19b85" if not green else "#a5a49b")
        d.polygon([(x,0),(x+w,0),(x+w,54),(x,63)],fill="#635a58" if not green else "#62676b")
        d.line((x,62,x+w,53),fill="#cec1a9",width=2)
        for y in range(73,260,17):
            d.line((x,y,x+w,y),fill="#aa947f" if not green else "#9d9e98")
        door_frame(im,x+9,112 if not green else 98,73,143 if not green else 157,green)
        d.polygon([(x+13,262),(x+68,262),(x+80,271),(x+2,271)],fill="#655348" if not green else "#586263")
        d.rectangle((x+39,89,x+54,93),fill="#5b5654")
        d.rectangle((x+40,90,x+53,92),fill="#eed5a1")
    d.rectangle((95,0,100,421),fill="#313344")
    # Thin edge of light under each closed door.
    d.line((14,255,78,255), fill="#edbb78",width=2)
    d.line((112,256,177,256),fill="#d5d1a2",width=2)
    return im

def office(t,mode):
    im=scene("dayOffice")
    d=ImageDraw.Draw(im)
    def monitor(x,y,w,h,folder=False):
        d.rectangle((x,y,x+w,y+h),fill="#303849")
        d.rectangle((x+2,y+2,x+w-2,y+h-2),fill="#d4ddcf")
        d.rectangle((x+2,y+2,x+w-2,y+6),fill="#708f92")
        if folder:
            d.rectangle((x+6,y+11,x+15,y+21),fill="#b1894e")
            d.rectangle((x+7,y+10,x+11,y+13),fill="#cca766")
            d.rectangle((x+6,y+14,x+15,y+21),fill="#e3bd76")
        left=x+19 if folder else x+6
        for yy in range(y+11,y+h-3,5):
            d.line((left,yy,x+w-5,yy),fill="#9baca3")
        for xx in range(left+4,x+w-5,9):
            d.line((xx,y+10,xx,y+h-4),fill="#aabab3")
        yy=y+15+round(t*4)
        d.rectangle((left,yy,x+w-7,yy+3),outline="#5a8c80")
    if mode=="work":
        return im
    if mode=="missed":
        # Closed foreground monitor stays empty while two colleagues work behind it.
        person(im,62,126,.49,facing=1,rear=True)
        person(im,98,123,.52,facing=-1,partner=True,rear=True)
        monitor(90,142,20,15)
        im.paste(scene("dayOffice").crop((29,178,169,289)),(29,178))
        d.rounded_rectangle((56,316,142,377),9,fill="#363c4b",outline="#5f6574",width=3)
        for y in range(328,365,4):
            d.line((64,y,134,y), fill="#485160")
        d.rectangle((94,376,104,399),fill="#474c58")
        return im
    if mode=="share":
        person(im,30,120,.61,senior=True,rear=True)
        # The distant worker sits beyond the nearest bank of screens.
        im.paste(scene("dayOffice").crop((29,177,168,287)),(29,177))
    monitor(35,186,125,80,mode=="share")
    if mode=="share":
        # In the next row the senior has his own screen, while the junior opens the shared folder.
        person(im,73,218,2.03,-1,rear=True,reach=round(4*t))
    else:
        person(im,-49,158,2.03,senior=True,reach=10+round(5*t))
        person(im,93,186,1.99,-1,rear=True)
    return im

def retire(t):
    im=scene("wakeMorningTwo")
    overlay=Image.new("RGBA",SIZE)
    d=ImageDraw.Draw(overlay)
    # Morning light crossing the bedding, drifting dust inside the same shaft.
    d.polygon([(0,107),(0,128),(117,220),(141,221)],fill=(255,217,148,round(8+7*t)))
    for x,y in [(12,127),(15,136),(24,141),(39,146),(30,152),(47,158),(54,162),(69,174),(12,148),(51,170)]:
        xx=x+round(t*3); yy=y-round(t*4)
        d.line((xx,yy,xx+1,yy),fill=(255,232,181,round(90+55*t)))
    return Image.alpha_composite(im.convert("RGBA"),overlay).convert("RGB")

def main():
    shots={"housing":lambda t:home(t),"doors":doors,"listing":lambda t:home(t,True),
           **{n:(lambda t,m=n:office(t,m)) for n in ["work","demonstrate","share","missed"]},
           "retire":retire}
    for name,draw in shots.items():
        draw(0).save(OUT/(name+".webp"),lossless=True)
        if name in ("listing","demonstrate","share","retire","housing"):
            frames=[draw((1-sin(pi/2+2*pi*i/16))/2) for i in range(16)]
            frames[0].save(OUT/(name+"-motion.webp"),save_all=True,append_images=frames[1:],
                           duration=150,loop=0,lossless=True,method=4)
if __name__=="__main__": main()
