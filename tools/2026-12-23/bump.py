import re,sys,json
f=sys.argv[1]; h=open(f,encoding='utf-8').read()
def one(p,r):
    global h
    h,n=re.subn(p,lambda m:m.expand(r),h,count=1); assert n==1,p
one(r'<!-- build 5\.26[^>]*-->','<!-- build 5.26s-2026-12-23 · Encyclopedia rebuilt, translator credits -->') if '<!-- build ' in h else None
one(r'APP_VERSION_NAME="[^"]*"','APP_VERSION_NAME="5.26s"')
if re.search(r'a=3\d\d,c=p\(\)',h): one(r'a=3\d\d,c=p\(\)','a=326,c=p()')
e={"version":"5.26s","date":"December 2026","items":[{"t":"Encyclopedia rebuilt: 659 articles, with new long articles on Plato, Socrates, Aristotle, Plotinus, the Forms, the One and the Good","keys":[]},{"t":"Museum pictures in the Encyclopedia","keys":[]},{"t":"Corrected translator credits for Livy, Porphyry, Iamblichus, Proclus, Euclid and Xenophon’s Constitution of Sparta","keys":[]}]}
m=re.search(r'(<script id="hv-changelog"[^>]*>)(\s*\[)',h)
if m and '"5.26s","date"' not in h: h=h[:m.end()]+json.dumps(e,ensure_ascii=False)+','+h[m.end():]
json.loads(re.search(r'<script id="hv-changelog"[^>]*>(.*?)</script>',h,re.S)[1]) if m else 0
open(f,'w',encoding='utf-8').write(h); print('bumped',f)
