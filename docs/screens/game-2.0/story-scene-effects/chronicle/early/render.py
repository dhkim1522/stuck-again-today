"""Render the early chronicle at its native dot grid. Run with uv run --with pillow python render.py."""
from pathlib import Path
from random import Random
from tempfile import TemporaryDirectory
from subprocess import run
from math import sin, pi
from PIL import Image, ImageDraw, ImageEnhance

OUT = Path(__file__).resolve().parent
ROOT = next(p for p in OUT.parents if (p/'src/assets').exists())
ASSETS = ROOT/'src/assets/redesign/scenes'
W, H = 195, 422

def scenery(name):
    return Image.open(ASSETS/(name+'.png')).convert('RGB').resize((W,H),Image.Resampling.BOX)

def tint(im, color, alpha):
    return Image.blend(im,Image.new('RGB',im.size,color),alpha)

def person(im,x,y,scale,who='a',direction=1,step=0,seated=False,gesture=0,weekend=False,phone=False):
    """Local sprite anchored at the soles, with separately pivoted limbs."""
    s=Image.new('RGBA',(58,83))
    d=ImageDraw.Draw(s)
    outline='#35303a'; hair='#322c35';skin='#bb826e';light='#e3aa86'
    coat,lit,shade=(('#916148','#b98a64','#664951') if who=='b' else ('#405568','#637783','#344052'))
    if weekend: coat,lit,shade=(('#9f7979','#c59888','#795967') if who=='b' else ('#71817b','#9caa91','#525f61'))
    def poly(p,c):d.polygon(p,fill=c)
    def line(p,c,w=1):d.line(p,fill=c,width=w)
    # Trousers, cuffs and leather soles.
    for i,(hip,delta) in enumerate([(24,-step),(30,step)]):
        knee=(hip+delta//2+(9 if seated else 0),62)
        foot=(hip+delta+(9 if seated else 0),76-abs(delta)//3)
        color=['#393946','#4c4b56'][i]
        line([(hip,48),knee,foot],outline,7);line([(hip,48),knee,(foot[0],foot[1]-1)],color,5)
        poly([(foot[0]-3,foot[1]-1),(foot[0]+2,foot[1]-1),(foot[0]+6,foot[1]+1),(foot[0]+6,foot[1]+3),(foot[0]-3,foot[1]+3)],'#34313b')
        line([(foot[0]+2,foot[1]),(foot[0]+5,foot[1]+1)],'#78655f')
    poly([(21,23),(28,22),(33,24),(35,30),(33,39),(36,51),(32,54),(17,52),(19,40),(17,31)],shade)
    poly([(21,24),(29,24),(32,29),(30,39),(33,49),(19,49),(21,35),(18,31)],coat)
    poly([(20,25),(26,24),(23,31),(20,33)],lit)
    line([(28,29),(28,43),(30,49)],shade)
    line([(20,43),(25,41)],lit)
    # Collared shirt and neck.
    poly([(23,18),(29,18),(29,24),(26,27),(22,24)],skin)
    poly([(22,24),(26,26),(29,23),(28,29),(25,30)],'#d5c5aa')
    # Three-quarter head, small ear and a stepped nose.
    poly([(19,9),(22,5),(29,5),(33,9),(32,14),(34,16),(32,17),(31,21),(27,23),(22,20),(20,18)],skin)
    poly([(26,9),(31,10),(31,14),(33,16),(31,16),(30,20),(27,21),(25,18)],light)
    line([(30,14),(31,14)],'#55434a')
    poly([(17,10),(18,6),(22,3),(29,3),(33,6),(34,10),(31,11),(28,9),(26,12),(24,12),(23,16),(21,15),(21,20),(18,18)],hair)
    line([(20,7),(23,5),(28,5)],'#5c4850')
    if who=='b':
        poly([(18,11),(23,12),(22,20),(24,24),(22,27),(16,26),(18,21),(16,19)],hair)
        line([(19,15),(20,21),(18,24)],'#604a4e')
    arm=[(22,29),(23,39),(26-step//2,48)]
    if seated or phone: arm=[(22,29),(27,39),(38+gesture,36-gesture)]
    line(arm,shade,6);line(arm,coat,4)
    line([arm[-1],(arm[-1][0]+2,arm[-1][1]+1)],light,3)
    if phone:
        xx,yy=arm[-1];poly([(xx+1,yy),(xx+1,yy-7),(xx+6,yy-8),(xx+6,yy-1)],outline)
        line([(xx+3,yy-6),(xx+4,yy-3)],'#bbd8d3',2)
    if direction<0: s=s.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    s=s.resize((round(58*scale),round(83*scale)),Image.Resampling.NEAREST)
    im.paste(s,(x-s.width//2,y-s.height),s)

def wood(d,box,seed,cols):
    x,y,X,Y=box;d.rectangle(box,fill=cols[0]);rng=Random(seed)
    for _ in range((X-x)*(Y-y)//20):
        a,b=rng.randrange(x,X),rng.randrange(y,Y)
        d.line((a,b,min(X,a+rng.randrange(1,10)),b),fill=rng.choice(cols))

def cafe(empty,t):
    im=scenery('nightClear' if empty else 'dayAlley')
    im=tint(im,'#d6a080' if not empty else '#525572',.19);d=ImageDraw.Draw(im)
    # The street is seen through an entire wall of glass, above a walnut banquette.
    for x in [0,70,159,192]:
        wood(d,(x,0,x+4,243),x+7,('#59464a','#685051','#846559'))
        d.line((x+5,0,x+5,244),fill='#c99c7c')
    for y in [47,208]:
        d.rectangle((0,y,194,y+4),fill='#58464a')
        d.line((0,y+4,194,y+4),fill='#c19677')
    wood(d,(0,0,194,19),3,('#5b494c','#6e5552','#7a5c56'))
    for x,y in [(35,68),(125,53)]:
        d.line((x,18,x,y),fill='#433644')
        d.polygon([(x-4,y),(x+4,y),(x+12,y+8),(x+12,y+10),(x-12,y+10),(x-12,y+8)],fill='#615055')
        d.line((x-10,y+10,x+10,y+10),fill='#ffdea8',width=2)
    wood(d,(0,242,194,421),5,('#775d58','#84675b','#715653','#926d5a'))
    for y in [258,275,301,334,378]:d.line((0,y,194,y-5),fill='#574851',width=2)
    for x in [29,148]:
        d.rectangle((x,204,x+18,207),fill='#574850')
        d.rectangle((x+1,208,x+4,265),fill='#604a4a')
        d.rectangle((x,230,x+24,234),fill='#866651')
        d.line((x+22,233,x+26,265),fill='#5c484a',width=3)
    if not empty:
        person(im,52,268,.91,seated=True,gesture=round(2*sin(t)))
        person(im,138,266,.94,'b',-1,seated=True,gesture=round(1.5*sin(t+1)))
    # A small table at arm's reach, behind the foreground empty tables.
    d.polygon([(64,225),(125,223),(137,229),(67,233),(58,230)],fill='#b38969')
    d.line((60,231,135,229),fill='#624b4d',width=3)
    d.rectangle((95,232,99,262),fill='#49424a')
    d.line((85,264,109,263),fill='#51444b',width=3)
    for x in ([76,116] if not empty else []):
        d.rectangle((x,221,x+5,226),fill='#e7d2ad');d.point((x+6,223),fill='#e7d2ad')
    # Low dividing planter, uneven leaves, and a close table cut by the edge.
    rng=Random(92)
    for j in range(96):
        x=rng.randrange(0,42);y=rng.randrange(276,318)
        d.line((23,331,x,y),fill='#4e5751')
        d.polygon([(x-4,y),(x,y-3),(x+4,y-2),(x+1,y+2)],fill=rng.choice(['#516057','#68725d','#949373']))
    wood(d,(0,319,39,356),3,('#634e4d','#735651','#4c4347'))
    d.polygon([(121,321),(194,307),(194,341),(137,353),(110,340)],fill='#977259')
    for j in range(210):
        x=rng.randrange(121,195);y=rng.randrange(312,350)
        if 321-(x-121)*.18<y<349-(x-142)*.18 and x>127:
            d.line((x,y,min(x+rng.randrange(1,8),194),y-1),fill=rng.choice(['#a17a60','#8e6958','#987057']))
    d.line((111,341,136,354,194,343),fill='#5e4a4d',width=3)
    d.rectangle((154,348,160,416),fill='#52424a')
    if empty:
        for j in range(25):
            x=(j*53+round(t*2))%194;y=70+(j*29+round(t*6))%134
            d.line((x,y,x-1,y+3),fill='#a0a2ae')
    return im

def street(name,phase):
    is_day=name=='weekend';im=scenery('dayAlley' if is_day else 'nightClear')
    if is_day: im=tint(im,'#ffc388',.10)
    d=ImageDraw.Draw(im)
    a=phase/12;step=round(5*sin(2*pi*a*2));drift=round(3*sin(2*pi*a))
    pair=[(86+drift,310,1),(112+drift,309,1)] if name!='separate' else [(53-drift,319,-1),(132+drift,284,1)]
    for i,(x,y,face) in enumerate(pair):
        scale=(.61 if is_day else .68) if name!='separate' else (.56 if i else .69)
        contact=y-round(3*scale)
        shadow=Image.new('RGBA',im.size);sd=ImageDraw.Draw(shadow)
        sd.polygon([(x-6,contact-1),(x+5,contact-2),(x+13+step,contact+3),(x+14,contact+5),(x+7,contact+5)],fill=(40,38,57,99))
        im.paste(shadow,(0,0),shadow)
        person(im,x, y+(1 if step==0 else 0),scale,'b' if i else 'a',face,step*(1 if i else -1),weekend=is_day)
    return im

def platform(t):
    with TemporaryDirectory() as stage:
        output=Path(stage)/'station.png'
        run(['node',str(ROOT/'docs/pixel/render.cjs'),'stationMorning',str(5.7+t*0.74),'1',str(output)],check=True,capture_output=True)
        return Image.open(output).convert('RGB')

def render(name,frame):
    t=2*pi*frame/12
    if name in ('cafe','emptyCafe'):return cafe(name=='emptyCafe',t)
    if name in ('walk','weekend','separate'):return street(name,frame)
    if name=='platform':return platform(frame/12*2*pi)
    if name=='office':
        im=scenery('dayOffice');person(im,139,231,1.02,'b',-1,phone=True,gesture=round(sin(t)))
        desk=scenery('dayOffice');im.paste(desk.crop((0,180,195,422)),(0,180))
        return im
    if name=='invitation':
        im=scenery('homeNight');person(im,173,453,2.65, direction=-1,seated=True,phone=True,gesture=round(sin(t)))
        return im
    im=tint(scenery('nightRain'),'#7d788a',.09)
    person(im,69,315,.81,phone=True,gesture=round(sin(t)))
    return im

if __name__=='__main__':
    for name in ['office','invitation','cafe','emptyCafe','walk','weekend','platform','message','separate']:
        frames=[render(name,i) for i in range(12)]
        frames[0].save(OUT/(name+'.webp'),lossless=True)
        frames[0].save(OUT/(name+'-motion.webp'),save_all=True,append_images=frames[1:],duration=150,loop=0,lossless=True,method=3)
