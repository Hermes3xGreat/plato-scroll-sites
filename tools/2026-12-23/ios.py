import re,json,gzip,base64,os,sys,hashlib
S='/home/claude/plato-scroll-sites/'; h=open('/tmp/ios.html',encoding='utf-8').read()
os.makedirs('ios/books',exist_ok=True)
site=open(S+'plato-scroll.html').read()
def raw(k):
    m=re.search(r'(<script id="book-%s"[^>]*>)(.*?)(</script>)'%k,h,re.S); return m
def ent(t): return json.JSONDecoder().raw_decode(t[t.index('[{'):])[0]
C={}
def ib(k):
    if k not in C: m=raw(k); C[k]=ent(gzip.decompress(base64.b64decode(m[2])).decode()) if m else []
    return C[k]
def sb(k): return C.setdefault('s:'+k,None) or C.__setitem__('s:'+k,ent(open(S+f'books/{k}.js').read())) or C['s:'+k]
num=lambda s:(int(re.match(r'\d+',s)[0]),(re.search(r'[a-e]',s) or 'a') and (re.search(r'[a-e]',s)[0] if re.search(r'[a-e]',s) else 'a'))
stat={'kept':0,'mapped':0,'book':0,'gone':0}
def mapu(u):
    m=re.match(r'#/read/([\w-]+)(?:/([ps])(.+))?$',u)
    if not m: return u
    k,t,v=m.groups(); I=ib(k)
    if not I: stat['gone']+=1; return None
    if not t: return u
    s=sb(k)
    if t=='p':
        n=int(v)
        if n<len(I) and n<len(s) and I[n]['t'][:60]==s[n]['t'][:60]: stat['kept']+=1; return u
        loc=next((str(s[i].get('st')) for i in range(min(n,len(s)-1),-1,-1) if re.match(r'\d+[a-e]?',str(s[i].get('st') or ''))),None)
    else:
        if any(str(e.get('st'))==v for e in I): stat['kept']+=1; return u
        loc=v if re.match(r'\d',v) else None
    L=[str(e['st']) for e in I if re.match(r'\d+[a-e]?$',str(e.get('st') or ''))]
    if loc and L:
        a=num(loc); c=[x for x in L if num(x)<=a and num(x)[0]>=a[0]-1]
        if c: stat['mapped']+=1; return f'#/read/{k}/s{max(c,key=num)}'
    stat['book']+=1; return f'#/read/{k}'
D=json.load(open(S+'data/encyclopedia.json'))
imgs={}
def pic(n):
    if n not in imgs:
        from PIL import Image; import io
        im=Image.open(S+'img/enc/'+n).convert('RGB'); im.thumbnail((760,760)); b=io.BytesIO(); im.save(b,'WEBP',quality=74,method=6); imgs[n]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
    return imgs[n]
for e in D:
    def f(m):
        u=mapu(m[2]); return m[3] if u is None else f'<a class="xref" data-nav="{u}" href="{u}">{m[3]}</a>'
    e['body']=re.sub(r'<a class="xref" data-nav="([^"]*)" href="([^"]*)">(.*?)</a>',f,e['body'],flags=re.S)
    if e.get('passages'):
        q=[]
        for x in e['passages']:
            u=mapu(x['url']); 
            if u: q.append(dict(x,url=u))
        e['passages']=q
    if (e.get('lib') or {}).get('url'):
        u=mapu(e['lib']['url']); e['lib']=dict(e['lib'],url=u) if u else None
    e['body']=re.sub(r'(?<=["\'])/img/enc/([\w.-]+)',lambda m:pic(m[1]),e['body'])
print(stat,len(imgs),sum(map(len,imgs.values()))/1e6)
js=json.dumps(D,ensure_ascii=False,separators=(',',':')).replace('</','<\\/'); m=re.search(r'(<script id="hermes-encyclopedia"[^>]*>)(.*?)(</script>)',h,re.S); h=h[:m.start(2)]+js+h[m.end(2):]
for k in('livy-3','livy-4','euclid-data'):
    m=raw(k); old=gzip.decompress(base64.b64decode(m[2])).decode(); new=open(S+f'books/{k}.js').read()
    if len(ent(old))!=len(ent(new)): print('!! length',k)
    a=old.index('[{'); L=json.JSONDecoder().raw_decode(old[a:])[1]; b=new.index('[{'); M=json.JSONDecoder().raw_decode(new[b:])[1]
    t=old[:a]+new[b:b+M]+old[a+L:]; h=h[:m.start(2)]+base64.b64encode(gzip.compress(t.encode(),9,mtime=0)).decode()+h[m.end(2):]
# credits via the shared patch on a stub folder is not possible (inlined), so do them here
i=site.index('id="hermes-manifest"'); j=site.index('{',i); new={b['meta']['key']:b['text'] for b in json.JSONDecoder().raw_decode(site[j:])[0]['books']}
C16='livy-1 livy-2 livy-3 livy-4 livy-5 porph-lifeplotinus porph-lifepyth porph-isagoge porph-faculties porph-marcella iamb-protrepticus iamb-fragments proclus-physics euclid-data constitution-of-sparta'.split()
i=h.index('id="hermes-manifest"'); j=h.index('{',i); mf,L=json.JSONDecoder().raw_decode(h[j:]); seg=h[j:j+L]
for k in C16:
    m=re.search(r'\{"meta":\s*\{"key":\s*"%s"'%k,seg); o,l=json.JSONDecoder().raw_decode(seg[m.start():]); s=seg[m.start():m.start()+l]
    for x in('translator','short','subtitle'):
        if x in o['text'] and x in new[k]: s=re.sub(r'("%s":\s*)%s'%(x,re.escape(json.dumps(o['text'][x],ensure_ascii=False))),lambda q:q[1]+json.dumps(new[k][x],ensure_ascii=False),s,count=1)
    assert json.loads(s)['text']['translator']==new[k]['translator'],k; seg=seg[:m.start()]+s+seg[m.start()+l:]
h=h[:j]+seg+h[j+L:]; open('ios/index.html','w',encoding='utf-8').write(h); print(len(h.encode()))
