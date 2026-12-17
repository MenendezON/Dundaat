from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json
shop=dict(slug="test",name="Maison Test",area="Mermoz",phone="+221 77 000 00 00",whatsapp="+221 77 000 00 00",pin=[14.7,-17.5],hours="9 h",landmark="Marché")
item=dict(id=10001,slug="test",title="Fauteuil Dakar",count=2,type="Salon",price=42000,size="60 x 60",note="Petite rayure",state="Bon",status="Disponible",sale=None,moves=[])
data=dict(items=[item],shops=[shop],version="v1")
events=[]
class Mock(BaseHTTPRequestHandler):
 def log_message(self,*a): pass
 def send(self,obj):
  raw=isinstance(obj,bytes)
  self.send_response(200)
  self.send_header("Content-Type","image/webp" if raw else "application/json")
  self.end_headers()
  self.wfile.write(obj if raw else json.dumps(obj).encode())
 def do_GET(self):
  if 'version_catalogue' in self.path:self.send(dict(version=data['version']))
  else:self.send(open('public/demo/1.webp','rb').read())
 def do_POST(self):
  args=json.loads(self.rfile.read(int(self.headers.get('content-length',0))) or '{}')
  if self.path.endswith('catalogue') and 'photo_' not in self.path:self.send(data)
  elif 'photo_' in self.path:self.send(('1'*36+'/')*3+'a'*64+'.webp')
  else:events.append(args);self.send(None)
server=ThreadingHTTPServer(('127.0.0.1',3310),Mock)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--disable-gpu'])
 page=b.new_page(viewport=dict(width=390,height=850))
 page.route("https://wa.me/**",lambda r:r.abort())
 page.on('pageerror',lambda e:print('ERROR',e))
 page.on("response",lambda r:print(r.url,r.status) if "/api/" in r.url else None)
 page.set_default_timeout(6000)
 def goto(url):
  r=page.goto('http://127.0.0.1:3100'+url,wait_until='networkidle')
  print(url,r.status,page.locator('body').inner_text()[:70])
  return r.status
 for route in ['/','/catalogue?quartier=Mermoz','/boutiques','/boutiques/test']:
  assert goto(route)==200
  assert page.locator('img[src="/media/10001/0"]').first.evaluate('e=>e.naturalWidth')>0
 path='/article/10001-fauteuil-dakar'
 assert goto(path)==200
 page.evaluate('window.open=()=>null')
 page.get_by_text('Commander sur WhatsApp',exact=True).click()
 page.wait_for_timeout(450)
 print(events)
 assert [e['action'] for e in events]==['vue','clic_whatsapp']
 item['status']='Vendu';data['version']='v2'
 page.evaluate('window.dispatchEvent(new Event("online"))')
 page.wait_for_selector('text=Autres pièces disponibles')
 assert len(events)==2
 data.update(items=[],shops=[],version='v3')
 assert goto(path)==404
 assert goto('/boutiques/test')==404
 assert goto('/catalogue')==200
 print('OK')
