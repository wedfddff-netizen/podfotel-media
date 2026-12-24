import json,sys,time,urllib.request,uuid,os,shutil,subprocess
B='http://127.0.0.1:8188'; IN='/content/comfyui/input/'
def fetch(u):
    n=u.split('/')[-1]; n='r_'+n
    if not os.path.exists(IN+n): urllib.request.urlretrieve(u,IN+n)
    return n
def gen(name,prompt,refs,mp=1.0,seed=7,steps=16):
    w=json.load(open('/content/comfyui/custom_nodes/ComfyUI-freefield/catalog/apps/product-shot/workflow.api.json'))
    w['4']['inputs']['text']=prompt; w['7']['inputs'].update(seed=seed,steps=steps)
    r=w['17']['inputs']; r['resolution.megapixels']=mp
    for i,u in enumerate(refs):
        k=str(100+i); w[k]={'class_type':'LoadImage','inputs':{'image':fetch(u)}}; r[f'images.image{i}']=[k,0]
    del w['11']; w['9']['inputs']['filename_prefix']='pf/'+name
    t=time.time()
    q=urllib.request.Request(B+'/prompt',json.dumps({'prompt':w}).encode(),{'Content-Type':'application/json'})
    try: pid=json.load(urllib.request.urlopen(q))['prompt_id']
    except urllib.error.HTTPError as e: print('ERR',name,e.read().decode()[:800]); return
    while True:
        h=json.load(urllib.request.urlopen(B+'/history/'+pid))
        if pid in h: break
        time.sleep(1)
    o=h[pid]['outputs'].get('9')
    if not o: print('FAIL',name,json.dumps(h[pid]['status'])[-900:]); return
    im=o['images'][0]; shutil.copy(f"/content/comfyui/output/{im['subfolder']}/{im['filename']}",f'/content/out/{name}.png')
    print('DONE',name,round(time.time()-t),'s',flush=True)
if __name__=='__main__':
    for j in json.load(open(sys.argv[1])): gen(**j)
