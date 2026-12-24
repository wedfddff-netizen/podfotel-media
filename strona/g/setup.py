# Uruchamia ComfyUI TYLKO lokalnie; na zewnatrz idzie wylacznie folder z gotowymi obrazami.
import os,subprocess,time,urllib.request,re,shutil,pathlib,sys
os.environ.setdefault('HF_HUB_ENABLE_HF_TRANSFER','0')
from huggingface_hub import hf_hub_download
R='black-forest-labs/flux-3-image-klein-comfy'
base='/content/comfyui/models/'
for f in ['diffusion_models/flux3-image-klein-int8-convrot.safetensors','text_encoders/qwen3vl_4b_int8_convrot.safetensors','vae/flux2-vae.safetensors']:
    try:
        t=time.time(); p=hf_hub_download(R,f); d=base+f; os.makedirs(os.path.dirname(d),exist_ok=True)
        if not os.path.exists(d): os.symlink(p,d)
        print('OK',f,round(time.time()-t),'s',flush=True)
    except Exception as e:
        print('MODEL-ERR',f,type(e).__name__,str(e)[:300]); sys.exit(1)
os.makedirs('/content/out',exist_ok=True)
subprocess.Popen('cd /content/comfyui && nohup python main.py --listen 127.0.0.1 --port 8188 > /content/comfy.log 2>&1 &',shell=True)
for i in range(180):
    try: urllib.request.urlopen('http://127.0.0.1:8188',timeout=1); print('COMFY OK',i); break
    except Exception: time.sleep(1)
else: print(open('/content/comfy.log').read()[-1500:])
if not os.path.exists('/usr/local/bin/cloudflared'):
    subprocess.run('wget -q https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -O /usr/local/bin/cloudflared && chmod +x /usr/local/bin/cloudflared',shell=True)
subprocess.Popen('cd /content/out && nohup python -m http.server 8900 --bind 127.0.0.1 > /dev/null 2>&1 &',shell=True)
subprocess.Popen('nohup cloudflared tunnel --url http://127.0.0.1:8900 > /content/tun.log 2>&1 &',shell=True)
for i in range(60):
    time.sleep(1); m=re.findall(r'https://[a-z0-9-]+\.trycloudflare\.com',open('/content/tun.log').read())
    if m: print('LINK:',m[0]); break
