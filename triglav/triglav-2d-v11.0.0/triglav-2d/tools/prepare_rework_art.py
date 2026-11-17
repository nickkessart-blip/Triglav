"""Register the v11 generated environments and the five four-pose costumes.
Only crops/resizes source images; keeps the original sources in assets/rework.
Run after prepare_art.py when rebuilding all assets.
"""
from pathlib import Path
import json
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/sprites'
pack=json.loads((ROOT/'asset-pack.json').read_text())
content=json.loads((ROOT/'content.json').read_text())
files=pack['default']['files']
def register(entry):
    files[:]=[f for f in files if f['key']!=entry['key']]
    files.append(entry)
def fit(im,side):
    bounds=im.getchannel('A').point(lambda a:255 if a>48 else 0).getbbox()
    if bounds:im=im.crop(bounds)
    ratio=min(side*.91/im.width,side*.91/im.height)
    im=im.resize((round(im.width*ratio),round(im.height*ratio)),Image.Resampling.LANCZOS)
    result=Image.new('RGBA',(side,side))
    result.alpha_composite(im,((side-im.width)//2,round(side*.94)-im.height))
    return result
im=Image.open(ROOT/'assets/rework/skins.png').convert('RGBA')
for col,hero in enumerate(['warrior','assassin','archer','support','mage']):
    cells=[im.crop(tuple(round(v) for v in (col*im.width/5,row*im.height/4,(col+1)*im.width/5,(row+1)*im.height/4))) for row in range(4)]
    key='hero_'+hero+'_alt';frames=[fit(c,80) for c in cells]
    frames[0].save(OUT/(key+'.png'))
    sheet=Image.new('RGBA',(320,80))
    for i,frame in enumerate(frames):sheet.alpha_composite(frame,(i*80,0))
    sheet.save(OUT/(key+'_sheet.png'))
    portrait='portrait_'+hero+'_alt';fit(cells[0],256).save(OUT/(portrait+'.png'))
    for image_key in (key,portrait):register({'type':'image','key':image_key,'url':'sprites/'+image_key+'.png'})
    register({'type':'spritesheet','key':key+'_sheet','url':'sprites/'+key+'_sheet.png','frameConfig':{'frameWidth':80,'frameHeight':80}})
    content['anims'][key]={name:{'key':key+'_'+name,'texture':key+'_sheet','frames':seq,'fps':fps,'loop':loop} for name,seq,fps,loop in [('idle',[0],5,True),('walk',[0,1,0,1],9,True),('attack',[2,3],11,False),('hit',[3,0],12,False)]}
for name in ('hall','caves','domain'):
    Image.open(ROOT/('assets/rework/'+name+'.png')).convert('RGB').save(ROOT/('assets/rework/'+name+'.jpg'),quality=91,optimize=True)
    register({'type':'image','key':'hub_'+name,'url':'rework/'+name+'.jpg'})
content['version']='v11.0.0'
(ROOT/'asset-pack.json').write_text(json.dumps(pack,ensure_ascii=False,indent=2))
(ROOT/'content.json').write_text(json.dumps(content,ensure_ascii=False,indent=2))
print(len(files),'assets;',len(content['anims']),'animation profiles')
