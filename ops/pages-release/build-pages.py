from pathlib import Path, PurePosixPath
import argparse, base64, gzip, hashlib, json, os, re, subprocess
ROOT=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def clean(s):
 p=PurePosixPath(s)
 if s!=p.as_posix() or p.is_absolute() or not p.parts or any(x in ('.','..') or x.startswith('.') for x in p.parts): raise ValueError(s)
 return p
def main():
 ap=argparse.ArgumentParser()
 ap.add_argument('--mode',choices=('candidate','recovery'),required=True)
 ap.add_argument('--source',type=Path,required=True)
 ap.add_argument('--lab-head',required=True)
 ap.add_argument('--output',type=Path)
 a=ap.parse_args()
 def git(*x):return subprocess.check_output(['git','-C',str(a.source),*x])
 l=json.loads((ROOT/'release-lock.json').read_bytes())
 assert a.lab_head==l['live_lab_head_at_draft'], 'Current Lab has drifted. Repin/rehearse; do not reuse old evidence.'
 pin=l['source_sha']; assert re.fullmatch('[0-9a-f]{40}',pin)
 plan=l['modes'][a.mode]
 transport=(ROOT/f'{a.mode}-files.json.gz.b64').read_bytes()
 assert sha(transport)==plan['transport_sha256'], 'release inventory transport drifted'
 manifest=gzip.decompress(base64.b64decode(transport.strip(),validate=True))
 assert sha(manifest)==plan['manifest_sha256'], 'release inventory drifted'
 paths=set(); actual=0
 if a.output:
  a.output.mkdir(exist_ok=False)
 p=subprocess.Popen(['git','-C',str(a.source),'cat-file','--batch'],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
 with p:
  for r in json.loads(manifest):
   path=clean(r['path']); assert path not in paths, path; paths.add(path)
   if 'overlay' in r:
    ov=ROOT/clean(r['overlay']); assert ov.is_file() and not ov.is_symlink()
    data=ov.read_bytes()
   else:
    expr=pin+':'+str(path)
    p.stdin.write(expr.encode()+b'\n');p.stdin.flush()
    oid,kind,n=p.stdout.readline().decode().strip().split()
    assert (oid,kind,int(n))==(r['git_blob_sha1'],'blob',r['bytes']),path
    data=p.stdout.read(int(n));assert p.stdout.read(1)==b'\n'
   assert len(data)==r['bytes'] and sha(data)==r['sha256'],path
   actual+=len(data)
   if a.output:
    f=a.output/path; f.parent.mkdir(parents=True,exist_ok=True)
    with f.open('xb') as out:out.write(data)
  p.stdin.close(); assert p.wait()==0
 assert len(paths)==plan['file_count'] and actual==plan['raw_bytes']
 assert PurePosixPath('index.html') in paths and PurePosixPath('confusion/web/teste-quarteirao/regiao1.html') in paths
 print(json.dumps({'mode':a.mode,'files':len(paths),'bytes':actual,'validated_source':pin,'output':str(a.output) if a.output else None}))
if __name__=='__main__':main()
