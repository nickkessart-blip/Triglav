"""Check packaged runtime assets and JS syntax. Run from any directory.

Python 3, Pillow and Node.js are development-time dependencies only.
"""
from pathlib import Path
import json, re, subprocess
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
manifest=json.loads((ROOT/'asset-pack.json').read_text())['default']
files=manifest['files'];keys={};issues=[]
for entry in files:
 key=entry['key'];p=ROOT/manifest['path']/entry['url']
 if key in keys:issues.append('Duplicate asset: '+key)
 keys[key]=entry
 if not p.is_file() or not p.stat().st_size:issues.append('Missing or empty asset: '+str(p));continue
 with Image.open(p) as im:
  im.verify()
 if entry['type']=='spritesheet':
  with Image.open(p) as im:
   fw=entry['frameConfig']['frameWidth'];fh=entry['frameConfig']['frameHeight']
   if im.width%fw or im.height%fh:issues.append('Frame grid mismatch: '+key)
   entry['frameCount']=(im.width//fw)*(im.height//fh)

content=json.loads((ROOT/'content.json').read_text());animation_count=0
for base,states in content['anims'].items():
 for state,entry in states.items():
  animation_count+=1;tex=keys.get(entry.get('texture',entry['key']))
  if not tex:issues.append('Missing animation texture: '+base+'/'+state);continue
  if any(not isinstance(n,int) or n<0 or n>=tex['frameCount'] for n in entry['frames']):issues.append('Frame out of bounds: '+base+'/'+state)

js_files=[p for p in (ROOT/'js').rglob('*.js') if 'libs' not in p.parts]
for p in js_files:
 result=subprocess.run(['node','--check',str(p)],capture_output=True,text=True)
 if result.returncode:issues.append(result.stderr)
inline=re.findall(r'<script>(.*?)</script>',(ROOT/'index.html').read_text(),re.S)
for code in inline:
 result=subprocess.run(['node','--check'],input=code,capture_output=True,text=True)
 if result.returncode:issues.append(result.stderr)
for path in (ROOT/'maps/rooms').glob('*.json'):
 data=json.loads(path.read_text())
 if not data.get('layers'):issues.append('Map has no layers: '+path.name)
for name in ['title','hub','caves','arena_forest','arena_swamp','arena_stone','arena_ice','boss','ritual']:
 p=ROOT/'assets/music'/(name+'.mp3')
 if not p.is_file() or p.stat().st_size<10000:issues.append('Missing/empty music: '+name)
if issues:raise SystemExit('\n'.join(issues))
print(json.dumps({'status':'pass','assets':len(files),'animations':animation_count,'jsFiles':len(js_files),'inlineScripts':len(inline),'maps':len(list((ROOT/'maps/rooms').glob('*.json'))),'musicTracks':9}))
