import zipfile,struct
src=zipfile.ZipFile('/tmp/apk/a.apk'); m=bytearray(src.read('AndroidManifest.xml'))
assert struct.unpack_from('<I',m,1912)[0]==316; struct.pack_into('<I',m,1912,326)
o='5.25'.encode('utf-16le'); assert m.count(o)==1; i=m.find(o); m[i:i+8]='5.26'.encode('utf-16le')
import os
out=zipfile.ZipFile('unsigned.apk','w'); D=(2026,12,23,18,30,0); done=set()
for it in src.infolist():
    if it.filename.startswith('META-INF/'): continue
    n=it.filename; d=bytes(m) if n=='AndroidManifest.xml' else open('and/'+n[7:],'rb').read() if n.startswith('assets/') else src.read(n)
    z=zipfile.ZipInfo(n,D); z.compress_type=it.compress_type; z.external_attr=it.external_attr; out.writestr(z,d,compresslevel=9); done.add(n)
for r,_,x in os.walk('and'):
    for f in sorted(x):
        n='assets/'+os.path.relpath(os.path.join(r,f),'and')
        if n not in done: z=zipfile.ZipInfo(n,D); z.compress_type=0; out.writestr(z,open(os.path.join(r,f),'rb').read())
out.close()
