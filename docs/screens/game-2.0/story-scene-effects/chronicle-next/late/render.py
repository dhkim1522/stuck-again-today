"""Render the six first-person stills and loops with uv run --with pillow python render.py."""
import runpy
from types import SimpleNamespace
import math
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

OUT = Path(__file__).resolve().parent
original = OUT.parents[1] / "chronicle" / "late" / "render.py"
art = SimpleNamespace(**runpy.run_path(str(original)))
near = Image.Resampling.NEAREST
size = (195, 422)


def cup(d, x, y):
    d.ellipse((x-9,y+1,x+9,y+5), fill="#634939")
    d.ellipse((x+3,y-9,x+11,y-1), outline="#d4b394",width=2)
    d.rounded_rectangle((x-6,y-10,x+6,y+2),3,fill="#dcbf9e")
    d.line((x-4,y-7,x-4,y-1), fill="#f2ddbd",width=2)
    d.ellipse((x-6,y-12,x+6,y-7),fill="#79523c",outline="#ecd3b4")


def table(im, y):
    # The same evening light is already baked into the room and the tabletop.
    surface = art.scene("homeNightTwo").crop((0,328,195,375)).resize((195,422-y),near)
    im.paste(surface,(0,y))
    d=ImageDraw.Draw(im)
    d.line((0,y,194,y),fill="#553c34",width=2)
    d.line((0,y+2,194,y+2),fill="#b27848")


def home(t, listing=False):
    room = art.scene("homeNightTwo")
    im=room.crop((0,0,195,182)).resize((195,252),near)
    canvas=Image.new("RGB",size)
    canvas.paste(im)
    art.person(canvas,92 if listing else 63,92,1.62,-1,partner=True,reach=round(t*4))
    table(canvas,230)
    d=ImageDraw.Draw(canvas)
    if listing:
        d.polygon([(2,185),(113,175),(116,242),(6,253)],fill="#363844")
        d.polygon([(6,189),(109,180),(111,238),(9,247)],fill="#ddd3b7")
        d.polygon([(10,196),(68,191),(69,229),(12,234)],fill="#a1b4bc")
        d.polygon([(11,213),(28,204),(39,209),(50,199),(67,205),(68,229),(12,234)],fill="#899583")
        d.polygon([(21,207),(34,195),(51,200),(52,227),(23,231)],fill="#e2c6a5")
        d.polygon([(17,208),(33,193),(54,199),(52,202),(34,198),(22,210)],fill="#855d4d")
        for x,y in [(25,211),(32,208),(40,208),(25,218),(33,216),(41,215)]:
            d.rectangle((x,y,x+3,y+4),fill="#657780")
        for k in range(4):
            y=191+8*k
            d.line((75,y,104-k*3,y-2),fill="#78857e",width=2 if k==0 else 1)
        d.polygon([(6,253),(116,242),(135,252),(21,266)],fill="#99998f")
        d.polygon([(14,254),(110,244),(120,249),(24,260)],fill="#60646a")
        for k in range(3):
            d.line((21+k*3,254+k,109+k*2,245+k),fill="#90928a")
        x=89+round(3*t)
        d.polygon([(x,211),(x+1,218),(x+3,216),(x+6,216)],fill="#4b5558")
    else:
        cup(d,75,239)
        cup(d,35,282)
        # Steam moves across the dark tabletop and fades against the far cuff.
        x=35+round(t*2)
        d.line([(x,267),(x-2,264),(x,260),(x+1,258)],fill="#c49c75")
    return canvas


def office(t, share=False):
    im=art.scene("dayOffice")
    d=ImageDraw.Draw(im)
    # Both workstations are visible from the demonstrator's chair.
    art.person(im,115,142,1.34,-1,reach=round(t*3))
    im.paste(art.scene("dayOffice").crop((115,279,195,422)),(115,279))
    d.rectangle((32,183,151,271),fill="#343645")
    d.rectangle((35,186,148,267),fill="#c9d2c3")
    d.rectangle((35,186,148,194),fill="#58727b")
    d.line((39,190,65,190),fill="#adc4bd")
    if share:
        for x,y,active in [(44,204,False),(74,204,True),(103,204,False)]:
            d.rectangle((x,y,x+8,y+6),fill="#b09159")
            d.rectangle((x,y+3,x+19,y+17),fill="#c4a166")
            d.polygon([(x+1,y+8),(x+21,y+7),(x+18,y+18),(x,y+18)],
                      fill="#eac786" if active else "#cfb67e")
            d.line((x+2,y+20,x+14,y+20),fill="#779084")
        d.rectangle((68,229,140,258),fill="#ebeadb",outline="#90a49b")
        for k in range(3):
            y=235+k*8
            d.rectangle((74,y-2,78,y+2),fill="#89a89a")
            d.line((83,y,120-k*5,y),fill="#899e96")
        cx,cy=90+round(4*t),222-round(t*4)
    else:
        for y in range(203,265,9):
            d.line((40,y,144,y),fill="#98ae9f")
        for x in (41,55,78,104,128,144):
            d.line((x,199,x,263),fill="#9eb2a7")
        for k in range(5):
            for x in (59,83,109):
                d.line((x,208+k*9,x+5+(k+x)%7,208+k*9),fill="#83988e")
        d.rectangle((78,221,104,230),outline="#477b73",width=2)
        cx,cy=101-round(4*t),230-round(3*t)
    d.polygon([(cx,cy),(cx+1,cy+8),(cx+3,cy+5),(cx+7,cy+5)],fill="#38434b")
    return im


def hospital(t):
    office_im=art.scene("dayOffice")
    im=Image.new("RGB",size)
    wall=ImageOps.colorize(office_im.crop((130,17,194,92)).convert("L"),"#a3afa6","#e5e1cd")
    im.paste(wall.resize((195,207),near))
    im.paste(office_im.crop((0,54,53,183)),(0,55))
    d=ImageDraw.Draw(im)
    d.rectangle((53,52,57,190),fill="#819693")
    d.rectangle((0,185,194,228),fill="#8a9f99")
    d.line((0,185,194,185),fill="#d0d2b9",width=3)
    d.rectangle((68,83,185,175),fill="#7e918b",outline="#c4c7b1",width=3)
    d.rectangle((74,89,179,167),fill="#c8d1bd")
    d.rectangle((79,95,175,155),fill="#acbcb2")
    for x in (83,151):
        d.rectangle((x,132,x+20,151),fill="#5c6f70")
        d.line((x+10,152,x+10,157),fill="#6a7c78",width=3)
    d.rectangle((72,158,183,169),fill="#ece0c2")
    d.rectangle((72,169,183,175),fill="#918878")
    # A simple hospital cross marks the reception counter and keeps it legible at phone scale.
    d.rounded_rectangle((97,53,154,74),3,fill="#567d77")
    d.rectangle((105,58,108,68),fill="#e7e6c8")
    d.rectangle((102,61,111,65),fill="#e7e6c8")
    d.line((120,63,143,63),fill="#dfdfc8",width=2)
    d.line([(138,59),(144,63),(138,67)],fill="#dfdfc8",width=2)
    floor=ImageOps.colorize(office_im.crop((5,380,185,422)).convert("L"),"#919c96","#dfd9c5")
    im.paste(floor.resize((195,212),near),(0,210))
    for y in (240,287,362):
        d.line((0,y,194,y),fill="#adb4a6")
    for end in (-118,48,223,380):
        d.line((89,210,end,421),fill="#adb4a6")
    # An adjoining waiting chair is seen in profile on the right.
    d.rounded_rectangle((149,202,207,276),9,fill="#667d7c",outline="#a4ada1",width=3)
    d.polygon([(127,273),(187,271),(209,280),(151,287),(125,280)],fill="#708888")
    d.line((152,284,150,322),fill="#77837f",width=4)
    d.line((187,282,192,319),fill="#77837f",width=3)
    # A companion in the adjoining seat holds the reception envelope in their lap.
    d.polygon([(194,241),(181,243),(157,258),(145,279),(152,297),(194,300)],fill="#495663")
    d.line([(149,278),(159,261),(180,249)],fill="#67717a",width=3)
    shift=round(t*2)
    d.polygon([(119,247+shift),(163,231+shift),(173,257+shift),(130,274+shift)],fill="#9e8668")
    d.polygon([(119,246+shift),(162,230+shift),(171,255+shift),(129,271+shift)],fill="#ddc5a0")
    d.line([(119,246+shift),(147,252+shift),(162,230+shift)],fill="#b09673")
    d.polygon([(194,205),(186,209),(180,229),(171,240+shift),(161,244+shift),
               (164,253+shift),(178,249+shift),(191,238),(194,232)],fill="#617b87")
    d.line([(187,213),(183,229),(176,238+shift)],fill="#8d9ea2",width=2)
    d.line((162,244+shift,165,252+shift),fill="#b1bab1",width=3)
    d.polygon([(162,244+shift),(159,243+shift),(153,242+shift),(151,244+shift),
               (155,247+shift),(149,247+shift),(148,250+shift),(155,252+shift),
               (164,250+shift)],fill="#c99879")
    return im


def ledger(t):
    im=art.scene("homeNightTwo")
    d=ImageDraw.Draw(im)
    # A quiet home workstation. The lines have no invented balances or prices.
    d.rectangle((45,199,144,263),fill="#48565a")
    for y in (215,232,249):
        d.line((49,y,140,y),fill="#536267")
    d.line([(50,232),(63,224),(75,234),(87,228),(102,242),(115,229),(128,225),(139,232)],
           fill="#bba581",width=2)
    d.line((139,232,139,232-round(2*t)),fill="#bba581",width=2)
    table(im,276)
    # Open household ledger with a spine, page edges and a house beside the rent entry.
    d.polygon([(13,279),(85,261),(105,263),(169,254),(187,310),(108,322),(26,342)],
              fill="#6b5144")
    left=[(10,274),(81,258),(99,260),(108,315),(23,334)]
    right=[(99,260),(163,250),(182,306),(108,315)]
    d.polygon(left,fill="#dfcba8")
    d.polygon(right,fill="#e8d7b7")
    d.line([(23,332),(107,314),(182,305)],fill="#aa9677",width=2)
    d.line((99,260,108,315),fill="#9c866e",width=2)
    for k in range(5):
        y=286+k*8
        d.line((24,y,90,y-15),fill="#baac91")
        d.line((110,y-21,164,y-29),fill="#c5b89b")
    d.line([(25,282),(25,275),(30,270),(37,273),(38,279),(25,282)],fill="#93705e",width=2)
    d.line((45,272,67,267),fill="#907968",width=2)
    for k in range(3):
        d.line((38,289+k*8,58+k*3,285+k*8),fill="#9a8872")
    x,y=134,283
    d.line((x,y,x+27,y-26),fill="#5d5b56",width=4)
    d.line((x+2,y-1,x+24,y-24),fill="#ab8e63",width=2)
    d.point((x-1,y+2),fill="#534d47")
    return im


def retire(t):
    im=art.scene("wakeMorning").convert("RGBA")
    light=Image.new("RGBA",size)
    d=ImageDraw.Draw(light)
    # The slant follows the existing stripes from the blind to the refrigerator.
    d.polygon([(86,89),(98,89),(9,168),(0,170),(0,162)],
              fill=(255,216,157,round(5+5*t)))
    for x,y in [(73,106),(58,120),(51,133),(39,135),(35,140),(61,115),(48,127)]:
        xx=x-round(2*t)
        yy=y+round(3*t)
        d.point((xx,yy),fill=(255,223,166,round(66+42*t)))
    return Image.alpha_composite(im,light).convert("RGB")


def render(name, draw):
    frames=[draw((1-math.cos(2*math.pi*i/16))/2) for i in range(16)]
    frames[0].save(OUT/f"{name}.webp",lossless=True)
    frames[0].save(OUT/f"{name}-motion.webp",save_all=True,append_images=frames[1:],
                   duration=150,loop=0,lossless=True,method=4)


if __name__=="__main__":
    shots={"housing":home,"listing":lambda t:home(t,True),
           "demonstrate":office,"share":lambda t:office(t,True),
           "hospital":hospital,"ledger":ledger,"retire":retire}
    for name in sys.argv[1:] or shots:
        render(name,shots[name])
