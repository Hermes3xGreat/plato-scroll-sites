"""Join and upload Plato Scroll 5.26s to R2 (needs boto3 and ~/.r2/creds with the bucket key, or AWS_* variables)."""
import boto3,glob,hashlib,os,re,sys
B='plato-scroll-downloads'; EP='https://f7a237584e76d85f2a88d2a06a0f6ae6.r2.cloudflarestorage.com'
H=os.path.dirname(os.path.abspath(__file__)); W=dict(reversed(l.split()) for l in open(f'{H}/SHA256SUMS.txt'))
CT={'.apk':'application/vnd.android.package-archive','.exe':'application/vnd.microsoft.portable-executable','.deb':'application/vnd.debian.binary-package','.gz':'application/gzip','.zip':'application/zip','.txt':'text/plain'}
s3=boto3.client('s3',endpoint_url=EP,region_name='auto')  # set AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY from the creds file first
for n,sha in W.items():
    f=f'{H}/{n}'; p=sorted(glob.glob(f+'.part-*'))
    if p and not os.path.exists(f): open(f,'wb').write(b''.join(open(x,'rb').read() for x in p))
    if not os.path.exists(f): print('skip',n); continue
    assert hashlib.sha256(open(f,'rb').read()).hexdigest()==sha,n
    for k in('5.26s/','latest/'):
        s3.upload_file(f,B,k+n,ExtraArgs={'ContentType':CT[os.path.splitext(n)[1]],'ContentDisposition':'attachment'}); print('up',k+n)
