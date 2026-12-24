#!/usr/bin/env python3
"""Bring an app build up to the website of 23 Dec 2026.
usage: apply_site_2026_12_23.py <assets folder with index.html and books/> [<checkout of plato-scroll-sites>]
Updates: 16 translator credits, 3 book files (livy-3, livy-4, euclid-data), the inlined Encyclopedia and its pictures.
Works on Android assets, the desktop app/ folder and the Apple page. Keys the edition does not have are skipped. Safe to rerun.
Then, as usual: bump version name/code, sign, repack desktop, upload to R2 <version>/ and latest/, update version.json."""
import json,os,re,sys,shutil
A=sys.argv[1]; R=sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
J=json.loads
h=open(f'{A}/index.html',encoding='utf-8').read()
site=open(f'{R}/plato-scroll.html',encoding='utf-8').read()
def man(t):
    i=t.index('id="hermes-manifest"'); j=t.index('{',i); o,n=json.JSONDecoder().raw_decode(t[j:]); return j,n,o
C='livy-1 livy-2 livy-3 livy-4 livy-5 porph-lifeplotinus porph-lifepyth porph-isagoge porph-faculties porph-marcella iamb-protrepticus iamb-fragments proclus-physics euclid-data euclid-optics constitution-of-sparta'.split()
new={b['meta']['key']:b['text'] for b in man(site)[2]['books'] if b['meta']['key'] in C}
j,n,_=man(h); seg=h[j:j+n]; done=[]
for k in C:
    m=re.search(r'\{"meta":\s*\{"key":\s*"%s"'%k,seg)
    if not m: continue
    o,l=json.JSONDecoder().raw_decode(seg[m.start():]); s=seg[m.start():m.start()+l]
    for f in('translator','short','subtitle'):
        if f in o['text'] and f in new[k] and o['text'][f]!=new[k][f]:
            q=re.sub(r'("%s":\s*)%s'%(f,re.escape(json.dumps(o['text'][f],ensure_ascii=False))),lambda x:x[1]+json.dumps(new[k][f],ensure_ascii=False),s,count=1); assert q!=s,(k,f); s=q
    assert J(s)['text']['translator']==new[k]['translator']; seg=seg[:m.start()]+s+seg[m.start()+l:]; done.append(k)
h=h[:j]+seg+h[j+n:]; print('credits',len(done))
keys={b['meta']['key'] for b in J(seg)['books']}
D=json.load(open(f'{R}/data/encyclopedia.json',encoding='utf-8')); D2=json.dumps(D,ensure_ascii=False,separators=(',',':'))
im=sorted(set(re.findall(r'/img/enc/([\w.-]+)',D2))); D2=re.sub(r'(?<=["\'])/img/enc/','img/enc/',D2).replace('</','<\\/'); J(D2)
m=re.search(r'(<script id="hermes-encyclopedia"[^>]*>)(.*?)(</script>)',h,re.S); assert m; old=len(J(m[2])); h=h[:m.start(2)]+D2+h[m.end(2):]
os.makedirs(f'{A}/img/enc',exist_ok=True); [shutil.copy(f'{R}/img/enc/{x}',f'{A}/img/enc/{x}') for x in im]; print('encyclopedia',old,'->',len(D),'pictures',len(im))
for k in('livy-3','livy-4','euclid-data'):
    if k in keys and os.path.exists(f'{A}/books/{k}.js'): shutil.copy(f'{R}/books/{k}.js',f'{A}/books/{k}.js'); print('book',k)
    elif k in keys: print('!! book',k,'is inlined in this build: rebuild it from books/%s.js'%k)
open(f'{A}/index.html','w',encoding='utf-8').write(h); print('index.html',len(h.encode()))
