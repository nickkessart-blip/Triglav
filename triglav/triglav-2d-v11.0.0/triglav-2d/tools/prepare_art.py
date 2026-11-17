"""Extract and fit generated atlas cells; preserve source PNGs and alpha.

Requires Pillow, only for rebuilding assets. The game has no Python dependencies.
Run from the project root after putting the source atlases in assets/source.
"""
from pathlib import Path
import json
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/sprites'
OUT.mkdir(parents=True, exist_ok=True)
files = []
anims = {}

def cell(im, col, row, cols, rows):
    box = tuple(round(v) for v in (col*im.width/cols,row*im.height/rows,(col+1)*im.width/cols,(row+1)*im.height/rows))
    result=im.crop(box).convert('RGBA')
    # Cropping/registration only, no repainting or background removal.
    bounds=result.getchannel('A').point(lambda a:255 if a>48 else 0).getbbox()
    return result.crop(bounds) if bounds else result

def fit(im, side, fill=.90):
    ratio=min(side*fill/im.width,side*fill/im.height)
    im=im.resize((round(im.width*ratio),round(im.height*ratio)),Image.Resampling.LANCZOS)
    canvas=Image.new('RGBA',(side,side))
    canvas.alpha_composite(im,((side-im.width)//2,round(side*.94)-im.height))
    return canvas

def image(key, im):
    im.save(OUT/(key+'.png'))
    files.append({'type':'image','key':key,'url':'sprites/'+key+'.png'})

def animated(key, frames, side):
    prepared=[fit(f,side) for f in frames]
    image(key,prepared[0])
    sheet=Image.new('RGBA',(side*len(prepared),side))
    for i,f in enumerate(prepared):sheet.alpha_composite(f,(i*side,0))
    sheet.save(OUT/(key+'_sheet.png'))
    tex=key+'_sheet'
    files.append({'type':'spritesheet','key':tex,'url':'sprites/'+key+'_sheet.png','frameConfig':{'frameWidth':side,'frameHeight':side}})
    framesets={'idle':([0],5,True),'walk':([0,1,0,1],9,True),'attack':([2,3],11,False),'hit':([3,0],12,False)} if len(prepared)==4 else {'idle':([0],5,True),'walk':([0,1],6,True),'attack':([1,0],7,False),'hit':([1,0],12,False)}
    anims[key]={name:{'key':key+'_'+name,'texture':tex,'frames':seq,'fps':fps,'loop':loop} for name,(seq,fps,loop) in framesets.items()}

heroes=['warrior','assassin','archer','support','mage']
im=Image.open(ROOT/'assets/source/heroes.png')
for c,hero in enumerate(heroes):
    animated('hero_'+hero,[cell(im,c,r,5,4) for r in range(4)],80)
    image('portrait_'+hero,fit(cell(im,c,0,5,4),256))

im=Image.open(ROOT/'assets/source/enemies.png')
for c,kind in enumerate(['grunt','shooter','charger','bomber']):
    animated('enemy_'+kind,[cell(im,c,r,4,4) for r in range(4)],72)
    # The forest uses the original atlas; other regions are replaced below.
    for region in ['forest','swamp','stone','ice']:
        key='enemy_'+kind+'_'+region
        image(key,fit(cell(im,c,0,4,4),72))
        anims[key]={k:{**v,'key':key+'_'+k} for k,v in anims['enemy_'+kind].items()}

for region in ['swamp','stone','ice']:
    im=Image.open(ROOT/'assets/source'/('enemies_'+region+'.png'))
    for c,kind in enumerate(['grunt','shooter','charger','bomber']):
        key='enemy_'+kind+'_'+region
        files[:]=[f for f in files if f['key']!=key]
        animated(key,[cell(im,c,r,4,4) for r in range(4)],72)

im=Image.open(ROOT/'assets/source/bosses.png')
for c,reg in enumerate(['forest','swamp','stone','ice']):animated('enemy_boss_'+reg,[cell(im,c,r,4,2) for r in range(2)],128)
image('enemy_boss',fit(cell(im,0,0,4,2),128))

im=Image.open(ROOT/'assets/source/props.png')
props=[('deco_tree',96),('deco_tree2',96),('deco_bush',64),('deco_rock',64),
       ('bld_portal',112),('bld_shrine',96),('bld_forge',112),('bld_fountain',96),
       ('bld_throne',112),('bld_ossuary',112),('bld_tower',112),('bld_shop',112),
       ('deco_campfire',64),('room_barrel',48),('room_pillar',80),('reward_chest',64)]
for i,(key,side) in enumerate(props):image(key,fit(cell(im,i%4,i//4,4,4),side))
image('room_rock',fit(cell(im,3,0,4,4),56))
image('room_gate',fit(cell(im,0,1,4,4),96))
for key,col,row,side in [('camp_hunters',1,2,96),('camp_alchemists',2,1,96),('camp_priests',1,1,96),('deco_cliff',3,0,80),('deco_hill',3,0,64)]:
    image(key,fit(cell(im,col,row,4,4),side))

im=Image.open(ROOT/'assets/source/npcs.png')
npcs=[('god',80),('npc_merchant',72),('npc_guard',72),('npc_child',56),
      ('spirit_perun',88),('spirit_veles',88),('spirit_morana',88),('spirit_stribog',88),
      ('spirit_lada',88),('spy_shadow',64),('dark_throne',112),('bld_altar',96)]
for i,(key,side) in enumerate(npcs):image(key,fit(cell(im,i%4,i//4,4,3),side))

im=Image.open(ROOT/'assets/source/environment.png')
for key,col,row,side in [('room_wall',0,0,80),('deco_cliff',1,0,80),('ladder',2,0,72),('ladder_down',3,0,72),
 ('camp_hunters',0,1,96),('camp_alchemists',1,1,96),('camp_priests',2,1,96),('bld_training',3,1,96),
 ('deco_waterfall',0,2,128),('deco_ice_crystal',1,2,80),('deco_fern',2,2,64),('deco_dead_tree',3,2,96),
 ('deco_torch',0,3,64),('deco_bones',1,3,64),('deco_sign',2,3,64),('room_rune',3,3,64)]:
    # Overriding a draft alias keeps one authoritative manifest entry per key.
    files[:]=[f for f in files if f['key']!=key]
    image(key,fit(cell(im,col,row,4,4),side))

files.append({'type':'image','key':'menu_art','url':'ui/menu.jpg'})
(ROOT/'asset-pack.json').write_text(json.dumps({'default':{'path':'assets/','files':files}},ensure_ascii=False,indent=2))
(ROOT/'content.json').write_text(json.dumps({'version':'v10.10.0','anims':anims},ensure_ascii=False,indent=2))
print(f'{len(files)} assets; {sum(len(v) for v in anims.values())} animation definitions')
