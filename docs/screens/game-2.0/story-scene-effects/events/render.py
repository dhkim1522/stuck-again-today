"""Run with uv run --with pillow python render.py from any directory."""
from pathlib import Path
from random import Random
from math import sin, pi
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageOps

OUT = Path(__file__).resolve().parent
ROOT = OUT.parents[4]
FONT = '/System/Library/Fonts/AppleSDGothicNeo.ttc'
NEAR = Image.Resampling.NEAREST
W, H = 195, 422
def font(n): return ImageFont.truetype(FONT,n)
def blend(a,b,t): return tuple(round(x+(y-x)*t) for x,y in zip(a,b))
def rgb(s): return tuple(bytes.fromhex(s.strip('#')))
def gradient(d,box,a,b):
    x,y,X,Y=box
    for i in range(y,Y+1): d.line((x,i,X,i),fill=blend(rgb(a),rgb(b),(i-y)/max(1,Y-y)))
def cafe(mode,lit=False):
    rng=Random(61)
    im=Image.new('RGB',(W,H),'#423747')
    d=ImageDraw.Draw(im)
    rect=lambda b,c:d.rectangle(b,fill=c)
    line=lambda p,c,w=1:d.line(p,fill=c,width=w)
    poly=lambda p,c:d.polygon(p,fill=c)
    oval=lambda b,c:d.ellipse(b,fill=c)
    walk=mode=='walk'
    # Sunset reflected in the glazing. Each row and skyline is on a single dot grid.
    gradient(d,(0,0,194,276),'46445e','fbb582')
    for k in range(26):
        x=rng.randrange(-14,195); y=rng.randint(48,157)
        line((x,y,x+rng.randint(3,26),y),'#aa8292')
    for depth,(sky,roof,window) in enumerate([('#938397','#746982','#dcac99'),('#686781','#54526a','#d8ab8c')]):
        x=-5
        while x<195:
            w=rng.randint(12,28); y=rng.randint(99,152)+25*depth
            rect((x,y,x+w,253),sky); rect((x-1,y,x+w,y+2),roof)
            for floor in range(y+7,248,10):
                for col in range(x+3,x+w-2,6):
                    if rng.random()>.46: rect((col,floor,col+2,floor+3),window)
            x+=w+2
    if not walk:
        for x in [14,108,172]:
            rect((x,45,x+4,247),'#514052');line((x+5,45,x+5,247),'#eac09c')
        for y in [56,163,224]:
            rect((0,y,194,y+4),'#674c50');line((0,y,194,y),'#d89b75')
        poly([(0,0),(194,0),(194,26),(0,49)],'#504052')
        for y in [20,25,30]: line((0,y+12,194,y-10),'#76575c',2)
        for x,y in [(38,54),(155,56)]:
            line((x,13,x,y),'#544153')
            poly([(x-3,y),(x+3,y),(x+11,y+10),(x+10,y+12),(x-10,y+12),(x-11,y+10)],'#81585a')
            line((x-9,y+11,x+9,y+11),'#ffdb9e',2)
        # Late-light bands across a plank table.
        poly([(0,238),(194,203),(194,421),(0,421)],'#483744')
        poly([(0,240),(194,205),(194,332),(0,385)],'#986a55')
        for i in range(790):
            x=rng.randrange(195);y=rng.randrange(204,384)
            if 240-.18*x<y<382-.27*x:
                line((x,y,x+rng.randrange(1,10),y-1),rng.choice(['#9e7057','#b88162','#90624f','#986657']))
        for y in [252,280,306,337,372]:
            line((0,y,194,y-45),'#73514b');line((0,y+2,194,y-43),'#c88d65')
        # Open clothbound menu matches the first meeting.
        poly([(-9,263),(35,249),(54,255),(79,244),(95,258),(57,276),(40,272),(0,286)],'#57454b')
        poly([(-9,260),(34,247),(53,253),(57,272),(38,269),(0,281)],'#dfc3a1')
        poly([(53,253),(77,241),(93,255),(57,272)],'#e8d3b2')
        for i in range(4):
            line((9,261+i*2,30,254+i*2),'#ba967c')
            line((62,254+i*2,75,248+i*2),'#c7a68a')
        # The off-centre vase and winter berries recur in the first meeting.
        for i in range(9):
            x=17+rng.randint(-24,19);y=rng.randint(127,175)
            line([(14,217),(12,193),(x,y)],'#674b4b')
            for j in range(4):
                u=x+rng.randint(-4,5);v=y+rng.randrange(-4,8)
                oval((u,v,u+2,v+3),rng.choice(['#a95e46','#c6764f','#d69567']))
        poly([(9,192),(16,192),(16,197),(20,201),(19,220),(6,222),(5,202),(10,197)],'#967d78')
        line([(10,193),(10,198),(7,204),(8,218)],'#e1bd9d',2)
        line((9,216,17,215),'#b7a599')
        def cup(x,y,s,blue):
            def box(coords):return tuple(round((x if i%2==0 else y)+v*s) for i,v in enumerate(coords))
            def ell(b,c):oval(box(b),c)
            def shape(p,c):poly([(round(x+a*s),round(y+b*s)) for a,b in p],c)
            ell((-28,9,32,19),'#80564c');ell((-26,6,28,16),'#ceb499');ell((-21,8,22,13),'#958782')
            outer='#e9d2ad'; shadow='#bc9c89'
            ell((16,-9,29,6),shadow);ell((18,-8,27,4),outer);ell((18,-5,24,1),'#956b58')
            shape([(-20,-11),(20,-11),(17,4),(11,10),(-9,11),(-17,5)],shadow)
            shape([(-18,-10),(18,-10),(15,3),(9,8),(-8,9),(-15,3)],outer)
            ell((-20,-15,20,-7),'#f7e2bf');ell((-17,-13,17,-8),'#a56d47');ell((-13,-12,11,-10),'#cb8e51')
            if blue:
                for dx in range(-12,15,6): ell((dx,-4,dx+3,5),'#718495')
            else:
                for dx,dy in [(-8,2),(0,3),(7,-1)]:
                    ell((dx-2,dy-1,dx+2,dy+2),'#bc795f');ell((dx+1,dy+2,dx+3,dy+4),'#a17662')
        if mode=='together': cup(132,223,.71,True)
        cup(101,281,1.06,False)
        # Chair and lower foreground in shadow to leave space for ending text.
        poly([(0,389),(194,335),(194,344),(0,399)],'#70514d')
        poly([(17,405),(112,376),(137,392),(133,396),(112,384),(22,413)],'#79605a')
    else:
        # Exterior glazing. Only the shop interior gets darker when its last lamp goes out.
        for y in range(0,296,13):
            rect((0,y,194,y+11),rng.choice(['#79636b','#826a70','#745e68']))
            for x in range(-22+(y//13%2)*19,200,37):
                line((x,y,x,y+12),'#574958')
        rect((24,77,169,279),'#433746')
        rect((30,97,94,255),'#675763');rect((98,97,163,274),'#655562')
        for a,b in [(34,91),(102,159)]:
            gradient(d,(a,103,b,241),'b48b78' if lit else '575462','f1bb81' if lit else '827077')
            for x in range(a+3,b-3,8):
                h=rng.randint(3,13);rect((x,185-h,x+4,185),'#8e756d' if lit else '#5e5963')
            rect((a,186,b,188),'#79615f' if lit else '#555160')
            for x,y in [(a+9,206),(a+31,208)]:
                rect((x,y,x+10,y+2),'#755958' if lit else '#514c58');line((x+1,y+2,x+1,y+16),'#615259')
            poly([(a,116),(b,141),(b,145),(a,120)],'#d2ac91' if lit else '#8b7780')
            line((a,126,b,151),'#bb9b90' if lit else '#776c79')
        line((131,103,131,122),'#564955');poly([(128,122),(134,122),(140,128),(122,128)],'#65545b')
        line((123,129,139,129),'#ffe4a6' if lit else '#ac8d7e',2)
        for x in (29,94,162):
            rect((x,96,x+3,274),'#50414d');line((x+3,98,x+3,273),'#a4877e')
        rect((151,197,153,208),'#c4a897');rect((33,245,92,253),'#6c5460')
        # Corded enamel sign and closure notice in the glass.
        rect((55,46,141,75),'#544651');rect((57,47,139,72),'#b9977e');rect((60,50,136,69),'#735956')
        d.text((76,49),'찻집',font=font(15),fill='#f0d5a6')
        line([(111,168),(123,157),(136,168)],'#7b6769');rect((109,167,138,183),'#dcc2a0')
        d.text((113,169),'폐점',font=font(10),fill='#715552')
        for y in [275,281,289]:rect((16,y,177,y+2),'#8b7880')
        gradient(d,(0,295,194,421),'736773','453f52')
        for y in [312,341,382]:line((0,y,194,y-8),'#574e60')
        for x in [-85,11,97,180]:line((99+(x-99)*.35,295,x,422),'#5a5061')
        # Canvas awning, scalloped hem and the climbing plant along the brick jamb.
        poly([(24,76),(168,76),(177,97),(16,97)],'#9d7468')
        for i in range(9):
            x=24+i*16;t=16+i*18
            poly([(x,76),(x+7,76),(t+8,96),(t,96)],'#b49382')
            rect((t,96,t+16,99),'#785b60')
            line((t+1,98,t+14,98),'#977772')
        for p in [(15,80),(180,122)]:
            x,y=p
            line([(x,y),(x-3,y+29),(x+1,y+53),(x-6,y+76)],'#544a58',2)
            for i in range(24):
                a=x+rng.randint(-7,6);b=y+rng.randrange(3,73)
                poly([(a,b),(a+4,b-2),(a+3,b+1),(a,b+2)],rng.choice(['#7f7968','#9a886e','#615c5e']))
        rect((179,202,183,281),'#695c69');line((180,202,180,279),'#98838a')
        for y in [215,260]:rect((177,y,185,y+2),'#534b5a')
        for _ in range(155):
            x=rng.randint(0,194);y=rng.randint(0,270)
            if 25<x<168 and y>44:continue
            line((x,y,x+rng.randint(1,4),y),rng.choice(['#91777e','#705e6a']))
    return im.resize((390,844),NEAR)

for kind in ('together','alone','walk'):
    frame=cafe(kind);frame.save(OUT/f'cafe-{kind}.webp', lossless=True)
def render_window_light():
    # A transparent local patch includes all light sources and reflected store light.
    on=cafe('walk',True).convert('RGBA')
    layer=Image.new('RGBA',on.size)
    for x0,x1 in [(34,91),(102,159)]:
        area=(x0*2,103*2,(x1+1)*2,242*2);layer.paste(on.crop(area),area[:2])
    layer.save(OUT/'cafe-walk-light.png',optimize=True)
render_window_light()

def paper(size, base, seed):
    """Combine broad pigment blooms and fine paper grain."""
    rng=Random(seed)
    width,height=size
    broad=Image.new('L',(max(4,width//40),max(4,height//40)))
    broad.putdata([rng.randrange(35,226) for _ in range(broad.width*broad.height)])
    wash=broad.resize(size,Image.Resampling.BICUBIC)
    grain=Image.frombytes('L',size,rng.randbytes(width*height))
    noise=Image.blend(wash,grain,.25)
    return ImageOps.colorize(noise, tuple(max(0,c-26) for c in base),tuple(min(255,c+20) for c in base)).convert('RGBA')

def lay(scene,obj,center,angle,shadow=True):
    obj=obj.rotate(angle,Image.Resampling.BICUBIC,expand=True)
    xy=(round(center[0]-obj.width/2),round(center[1]-obj.height/2))
    if shadow:
        dark=Image.new('RGBA',scene.size)
        patch=Image.new('RGBA',obj.size,(54,40,44,0));patch.putalpha(obj.getchannel('A').point(lambda p:p*9//20))
        dark.alpha_composite(patch,(xy[0]+3,xy[1]+7))
        scene.alpha_composite(dark.filter(ImageFilter.GaussianBlur(5)))
    scene.alpha_composite(obj,xy)

def make_event(stage):
    rng=Random(480);size=(900,400)
    scene=paper(size,(164,151,142),1);d=ImageDraw.Draw(scene)
    for y in range(15,400,47):
        d.line([(0,y+20),(240,y+8),(600,y-5),(900,y-16)],fill='#887c7b',width=2)
    for _ in range(310):
        x=rng.randint(-5,900);y=rng.randint(0,400)
        d.line((x,y,x+rng.randint(4,59),y-1),fill=rng.choice(['#ada095','#9e9087','#b2a598']))
    # Angled evidence photo borrows the warehouse and its carrier from the recorded footage.
    photo=paper((344,240),(233,220,195),4)
    src=Image.open(ROOT/'src/assets/events/robotNight.jpg').convert('RGB').crop((45,10,567,316))
    picture=ImageOps.fit(src,(319,194))
    photo.paste(ImageEnhance.Color(picture).enhance(.76),(12,12))
    lay(scene,photo,(182,169),8)
    # Two uneven sheets give the document a narrow cast shadow.
    back=paper((376,275),(200,182,157),5)
    lay(scene,back,(600,217),-4)
    if stage=='rumor':
        env=paper((414,255),(191,157,114),6)
        ed=ImageDraw.Draw(env)
        ed.polygon([(3,252),(201,104),(412,252)],fill='#c9ad86')
        ed.line([(2,253),(199,103),(412,253)],fill='#9e826b',width=2)
        ed.polygon([(1,1),(412,1),(213,148),(204,151),(192,146)],fill='#d5ba95')
        ed.line([(1,2),(191,147),(204,152),(214,149),(412,2)],fill='#9d816f',width=3)
        ed.line([(2,1),(193,144),(205,149),(214,146),(412,1)],fill='#e2c7a2',width=3)
        ed.ellipse((190,132,219,161),fill='#af8d72',outline='#9a7e68',width=2)
        ed.line((196,146,214,145),fill='#c3a486',width=2)
        # Dry flecks and uneven fibres soften the folded flap.
        fibre=ImageDraw.Draw(env,'RGBA')
        for _ in range(2500):
            x=rng.randrange(413);y=rng.randrange(254)
            fibre.line((x,y,x+rng.choice([0,1,1,2]),y),fill=rng.choice([(144,111,91,24),(245,225,182,45)]))
        lay(scene,env,(589,217),-7)
    else:
        doc=paper((385,294),(233,220,195),6)
        ed=ImageDraw.Draw(doc)
        ed.rectangle((16,16,368,279),outline='#beaf9a',width=1)
        ed.text((101,30),'공급 계약서',font=font(34),fill='#4b4c54',stroke_width=0)
        ed.line((42,88,341,87),fill='#8c8780',width=2)
        for y in [108,120,149,162,175,207,219]:
            end=rng.randint(195,333)
            ed.line([(45,y),(126,y+1),(end,y)],fill='#b0a697',width=2)
        # A dry vermilion impression remains on the paper after the stamp lifts.
        stamp=Image.new('RGBA',(54,54));sd=ImageDraw.Draw(stamp)
        sd.ellipse((3,3,51,51),outline='#a55950',width=4);sd.ellipse((8,8,46,46),outline='#ae665b',width=1)
        sd.text((12,10),'인',font=font(29),fill='#ac5c50')
        for _ in range(240):
            u,v=rng.randrange(54),rng.randrange(54);stamp.putpixel((u,v),(0,0,0,0))
        doc.alpha_composite(stamp,(279,208))
        lay(scene,doc,(586,203),-7)
    # Soft cotton-paper edge.
    edge=paper(size,(238,225,205),7)
    mask=Image.new('L',size,255);md=ImageDraw.Draw(mask)
    for x in range(900):
        top=round(4+2*sin(x/31)+rng.randint(0,6));base=round(5+2*sin(x/47)+rng.randint(0,6))
        md.line((x,0,x,top),fill=0);md.line((x,400-base,x,400),fill=0)
    for y in range(400):
        md.line((0,y,rng.randrange(3,9),y),fill=0);md.line((900-rng.randrange(3,9),y,900,y),fill=0)
    scene=Image.composite(scene,edge,mask.filter(ImageFilter.GaussianBlur(2.1)))
    scene.convert('RGB').save(OUT/f'robot-{stage}.webp',quality=86,method=6)
    if stage=='signed':
        # Separate lacquered seal, with a slightly skewed handle and worn brass ferrule.
        seal=Image.new('RGBA',(80,105));s=ImageDraw.Draw(seal)
        s.ellipse((12,82,67,99),fill='#974f47',outline='#69453f',width=2)
        s.rectangle((12,70,67,88),fill='#92745e',outline='#6b584e',width=2)
        s.ellipse((12,61,67,80),fill='#b39876',outline='#776459',width=2)
        s.polygon([(26,67),(29,56),(30,45),(25,32),(18,21),(20,12),(29,6),(42,4),(55,7),(61,15),(59,25),(50,38),(47,53),(51,68)],fill='#7e4940',outline='#69443f')
        s.line([(26,14),(31,10),(43,9),(52,12)],fill='#b47c5b',width=4)
        s.line([(28,28),(35,41),(35,57)],fill='#a66b54',width=3)
        s.arc((13,62,67,79),4,160,fill='#d2b78b',width=2)
        layer=Image.new('RGBA',size);lay(layer,seal,(700,238),-12,False)
        layer.save(OUT/'robot-seal.png',optimize=True)
for stage in ['rumor','signed']:make_event(stage)
