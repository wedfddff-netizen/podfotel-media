import json,sys,time,urllib.request,os,shutil,io
from PIL import Image
SIDE=.4
B='http://127.0.0.1:8188'; IN='/content/comfyui/input/'; OUT='/content/out/'
def ref(u,name,i,mp):
    """url albo nazwa z /content/out ; opcjonalnie #x,y,w,h ; przezroczystosc na szare tlo"""
    box=None
    if '#' in u: u,b=u.split('#'); box=[int(v) for v in b.split(',')]
    if u.startswith('http'):
        d=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'})).read(); im=Image.open(io.BytesIO(d))
    else: im=Image.open(OUT+u)
    if box: im=im.crop((box[0],box[1],box[0]+box[2],box[1]+box[3]))
    if im.mode!='RGB':
        im=im.convert('RGBA'); g=Image.new('RGBA',im.size,(150,150,150,255)); g.alpha_composite(im); im=g.convert('RGB')
    a=mp if i==0 else SIDE; k=(a*1048576/(im.width*im.height))**.5
    im=im.resize((max(16,round(im.width*k/16)*16),max(16,round(im.height*k/16)*16)),Image.LANCZOS)
    n=f'pf_{name}_{i}.png'; im.save(IN+n); return n
def gen(name,prompt,refs,mp=1.0,seed=7,steps=12):
    if os.path.exists(OUT+name+'.png'): print('SKIP',name,flush=True); return
    w=json.load(open('/content/comfyui/custom_nodes/ComfyUI-freefield/catalog/apps/product-shot/workflow.api.json'))
    w['4']['inputs']['text']=prompt; w['7']['inputs'].update(seed=seed,steps=steps)
    r=w['17']['inputs']; r.pop('resolution.megapixels',None); r['resolution']='keep resolution'
    for i,u in enumerate(refs):
        k=str(100+i); w[k]={'class_type':'LoadImage','inputs':{'image':ref(u,name,i,mp)}}; r[f'images.image{i}']=[k,0]
    del w['11']; w['9']['inputs']['filename_prefix']='pf/'+name
    t=time.time()
    q=urllib.request.Request(B+'/prompt',json.dumps({'prompt':w,'front':True}).encode(),{'Content-Type':'application/json'})
    try: pid=json.load(urllib.request.urlopen(q))['prompt_id']
    except urllib.error.HTTPError as e: print('ERR',name,e.read().decode()[:800],flush=True); return
    while True:
        h=json.load(urllib.request.urlopen(B+'/history/'+pid))
        if pid in h: break
        time.sleep(1)
    o=h[pid]['outputs'].get('9')
    if not o: print('FAIL',name,json.dumps(h[pid]['status'])[-900:],flush=True); return
    im=o['images'][0]; shutil.copy(f"/content/comfyui/output/{im['subfolder']}/{im['filename']}",OUT+name+'.tmp'); os.rename(OUT+name+'.tmp',OUT+name+'.png')
    print('DONE',name,Image.open(OUT+name+'.png').size,round(time.time()-t),'s',flush=True)
if __name__=='__main__':
    for j in json.load(open(sys.argv[1])):
        try: gen(**j)
        except Exception as e: print('EXC',j['name'],repr(e)[:300],flush=True)
