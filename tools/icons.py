"""Draws Gullak's clay icons: a cream gullak (piggy-bank pot) with a coin slot on terracotta."""
import glob
from PIL import Image, ImageDraw
CLAY=(181,83,47,255); CLAYD=(122,52,24,255); CREAM=(250,243,233,255); SAND=(255,216,168,255)
def pot(img, scale):
    """Draw the pot centred on img, filling `scale` of its height."""
    W,H=img.size; S=4; big=Image.new("RGBA",(W*S,H*S),(0,0,0,0)); d=ImageDraw.Draw(big)
    h=H*S*scale; cx,cy=W*S/2,H*S/2; w=h*1.22
    top=cy-h/2
    # lip + neck
    lw,lh=w*0.46,h*0.14; d.rounded_rectangle((cx-lw/2,top,cx+lw/2,top+lh),radius=lh*0.45,fill=CREAM)
    nw,nh=w*0.40,h*0.05; d.rectangle((cx-nw/2,top+lh-2,cx+nw/2,top+lh+nh),fill=CREAM)
    # coin slot
    sw,sh=lw*0.52,lh*0.26; d.rounded_rectangle((cx-sw/2,top+lh*0.37,cx+sw/2,top+lh*0.37+sh),radius=sh/2,fill=CLAYD)
    # body
    by=top+lh+nh*0.2; d.ellipse((cx-w/2,by,cx+w/2,top+h),fill=CREAM)
    # coin peeking in
    cr=h*0.12; ccy=top-cr*0.35; d.ellipse((cx-cr,ccy-cr,cx+cr,ccy+cr),fill=SAND)
    d.rounded_rectangle((cx-lw/2,top,cx+lw/2,top+lh),radius=lh*0.45,fill=CREAM)
    d.rounded_rectangle((cx-sw/2,top+lh*0.37,cx+sw/2,top+lh*0.37+sh),radius=sh/2,fill=CLAYD)
    # band on body
    bh=h*0.05; bcy=by+(top+h-by)*0.42; d.rounded_rectangle((cx-w*0.40,bcy,cx+w*0.40,bcy+bh),radius=bh/2,fill=(232,208,186,255))
    img.alpha_composite(big.resize((W,H),Image.LANCZOS))
def tile(n, round_=False, radius=0.24):
    im=Image.new("RGBA",(n,n),(0,0,0,0)); d=ImageDraw.Draw(im)
    if round_: d.ellipse((0,0,n-1,n-1),fill=CLAY)
    else: d.rounded_rectangle((0,0,n-1,n-1),radius=int(n*radius),fill=CLAY)
    pot(im,0.56 if round_ else 0.60); return im
res="android/app/src/main/res"
for dens,n in {"mdpi":48,"hdpi":72,"xhdpi":96,"xxhdpi":144,"xxxhdpi":192}.items():
    tile(n).save(f"{res}/mipmap-{dens}/ic_launcher.png")
    tile(n,True).save(f"{res}/mipmap-{dens}/ic_launcher_round.png")
    fg=Image.new("RGBA",(int(n*2.25),int(n*2.25)),(0,0,0,0)); pot(fg,0.36); fg.save(f"{res}/mipmap-{dens}/ic_launcher_foreground.png")
open(f"{res}/values/ic_launcher_background.xml","w").write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#B5532F</color>\n</resources>\n')
for p in glob.glob(f"{res}/drawable*/splash.png"):
    w,h=Image.open(p).size; im=Image.new("RGBA",(w,h),CREAM); s=int(min(w,h)*0.30)
    im.alpha_composite(tile(s),((w-s)//2,(h-s)//2)); im.convert("RGB").save(p)
for n in (192,512):
    tile(n).save(f"www/icons/icon-{n}.png")
    m=Image.new("RGBA",(n,n),CLAY); pot(m,0.46); m.save(f"www/icons/maskable-{n}.png")
tile(180,radius=0).save("www/icons/apple-touch-icon.png")
print("icons done")
