"""Search Commons for candidates, then apply only manually approved images."""
import ast,json,re,csv,urllib.request,urllib.parse,time,html,sys,shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parent
BASE=ROOT/'index.html'; REPORT=ROOT/'photo_review.csv'; OUT=ROOT/'index-v1.5.html'
UA='MealplanPhotoReview/1.0 (personal recipe photo review; Python urllib)'
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=25) as r: return r.read(),r.headers.get_content_type()
def clean(s): return html.unescape(re.sub('<[^>]+>','',s or '')).strip()
def data():
    s=BASE.read_text(encoding='utf-8'); a=s.index('recipes.push(...')+len('recipes.push(...'); rows,_=json.JSONDecoder().raw_decode(s[a:]); p=s.index('const raw='); p=s.index('[',p); raw=ast.literal_eval(s[p:s.index(']];',p)+2]); extra=s.index('raw.push(',p)+len('raw.push('); raw.extend(json.JSONDecoder().raw_decode(s[extra:].lstrip("."))[0]); return s,[(i,r[0],None) for i,r in enumerate(raw)]+[(i+24,r['name'],r.get('image')) for i,r in enumerate(rows)]
FIELDS=['id','recipe','status','approved','url','source','author','license','license_url','error']
def candidates(name):
    params={'action':'query','generator':'search','gsrsearch':name+' food filetype:bitmap','gsrnamespace':6,'gsrlimit':3,'prop':'imageinfo','iiprop':'url|extmetadata|mime','iiurlwidth':800,'format':'json'}
    obj=json.loads(get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(params))[0]);
    for p in sorted(obj.get('query',{}).get('pages',{}).values(),key=lambda x:x.get('index',999)):
        for im in p.get('imageinfo',[]):
            m=im.get('extmetadata',{}); val=lambda k:clean(m.get(k,{}).get('value','')); lic=val('LicenseShortName'); author=val('Artist'); lu=val('LicenseUrl')
            if not author or not lu or not re.match(r'^(CC BY(?:-SA)? [234]\.\d|CC0)',lic): continue
            if im.get('mime') not in ('image/jpeg','image/png','image/webp'): continue
            yield dict(url=im.get('thumburl',im['url']),source=im['descriptionurl'],author=author,license=lic,license_url=lu)
def search():
    _,rows=data(); existing=[]
    if REPORT.exists():
        with REPORT.open(encoding='utf-8-sig',newline='') as f: existing=list(csv.DictReader(f))
    done={int(r['id']) for r in existing if r['status']!='error'}; existing=[r for r in existing if r['status']!='error']
    for i,name,img in rows:
        if i in done: continue
        base=dict(id=i,recipe=name,approved='')
        try:
            if img and img.get('url'):
                # Validate using actual response, not merely HTTP status.
                try:
                    b,typ=get(img['url']); valid=typ.startswith('image/') and len(b)>100
                except Exception: valid=False
                if valid: found=[dict(base,status='existing_ok',url=img['url'])]
                else: found=[]
            else: found=[]
            if not found: found=[dict(base,status='candidate',**c) for c in candidates(name)] or [dict(base,status='no_candidate')]
        except Exception as e: found=[dict(base,status='error',error=str(e))]
        existing.extend(found)
        with REPORT.open('w',encoding='utf-8-sig',newline='') as f:
            w=csv.DictWriter(f,fieldnames=FIELDS);w.writeheader();w.writerows(existing)
        print(i,name,found[0]['status'],flush=True);time.sleep(1)
def apply():
    s,rows=data(); valid={i for i,_,_ in rows}; updates={}; folder=ROOT/'photos';folder.mkdir(exist_ok=True)
    with REPORT.open(encoding='utf-8-sig',newline='') as f:
        for r in csv.DictReader(f):
            if r['approved'].strip().lower() not in ('yes','y','1') or r['status']!='candidate': continue
            i=int(r['id']);
            if i not in valid or i in updates: continue
            try:
                if urllib.parse.urlparse(r['url']).hostname!='upload.wikimedia.org': raise ValueError('Not a Commons image URL')
                b,t=get(r['url']); ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[t]; name=f'{i}.{ext}'; (folder/name).write_bytes(b)
                updates[i]={'url':'photos/'+name,'author':r['author'],'license':r['license'],'source':r['source'],'licenseUrl':r['license_url']}
            except Exception as e: print('Failed',i,e)
    marker='const esc='; payload=json.dumps(updates,ensure_ascii=True).replace('<','\\u003c'); s=s.replace(marker,'const photoUpdates='+payload+'; recipes.forEach(r=>{if(photoUpdates[r.id])r.image=photoUpdates[r.id]});\n'+marker,1)
    OUT.write_text(s,encoding='utf-8'); (ROOT/'photo_credits.json').write_text(json.dumps(updates,indent=2),encoding='utf-8'); print('Applied',len(updates),'approved photos. Open',OUT)
if __name__=='__main__':
    if len(sys.argv)!=2 or sys.argv[1] not in ('search','apply'): print('Usage: python retrieve_photos.py search|apply');sys.exit(1)
    (search if sys.argv[1]=='search' else apply)()
