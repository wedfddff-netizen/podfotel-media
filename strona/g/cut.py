# wycinanie z tla (BiRefNet, licencja MIT) na procesorze/karcie Colaba
import subprocess,sys,io,urllib.request,time
from PIL import Image
try: import rembg
except Exception: subprocess.run('pip install -q "rembg[cpu]"',shell=True); import rembg
S=rembg.new_session(sys.argv[1]); OUT='/content/out/'
for a in sys.argv[2:]:
    n,u=a.split('=',1); t=time.time(); box=None
    if '#' in u: u,b=u.split('#'); box=[int(v) for v in b.split(',')]
    if u.startswith('http'): im=Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'})).read())).convert('RGB')
    else: im=Image.open(OUT+u).convert('RGB')
    if box: im=im.crop((box[0],box[1],box[0]+box[2],box[1]+box[3]))
    rembg.remove(im,session=S,post_process_mask=False).save(OUT+n+'.png'); print('CUT',n,im.size,round(time.time()-t),'s',flush=True)
