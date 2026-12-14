"""Publish the newest Lab code against exactly one previously reviewed media inventory."""
import argparse
import base64
import gzip
import hashlib
import json
from pathlib import Path
import re
import subprocess

BASE = '55fabddb43efd4e234d9d1679a40841bc1002c84'
MANIFEST = 'ca659bee31b008b52845337ccdc53757755f638e8cb3f99954df094cab5ccc30'
EVIDENCE = '80cc05cf2641f8ca0810f12c05e0b8b9846c73c2025293a67da37c6d6cb3f497'
TRANSPORT = '210c8415e2e7c5c7c0d95d38d8aab12a1b98bd30ef8f9a635fd9a3c9bffb1420'
CONTROL = {
    '.github/workflows/pages-release.yml',
    'ops/pages-release/build-pages.py',
    'ops/pages-release/candidate-files.json.gz.b64',
    'ops/pages-release/check-envelope.py',
    'ops/pages-release/overlays/candidate/confusion/web/teste-quarteirao/regiao1-midia-mount.generated.js',
    'ops/pages-release/overlays/candidate/confusion/web/teste-quarteirao/regiao1-midia-r2-preview.js',
    'ops/pages-release/overlays/candidate/confusion/web/teste-quarteirao/regiao1-perf-mobile.js',
    'ops/pages-release/overlays/candidate/confusion/web/teste-quarteirao/regiao1-poses.js',
    'ops/pages-release/overlays/candidate/confusion/web/teste-quarteirao/regiao1-torres-menu.css',
    'ops/pages-release/overlays/candidate/confusion/web/teste-quarteirao/regiao1-torres-ui.js',
    'ops/pages-release/overlays/candidate/confusion/web/teste-quarteirao/regiao1-vfx.js',
    'ops/pages-release/overlays/recovery/confusion/web/teste-quarteirao/regiao1-midia-r2-preview.js',
    'ops/pages-release/overlays/recovery/confusion/web/teste-quarteirao/regiao1-midia-recovery.generated.js',
    'ops/pages-release/overlays/recovery/confusion/web/teste-quarteirao/regiao1-midia-recovery.js',
    'ops/pages-release/overlays/recovery/confusion/web/teste-quarteirao/regiao1-perf-mobile.js',
    'ops/pages-release/overlays/recovery/confusion/web/teste-quarteirao/regiao1-poses.js',
    'ops/pages-release/overlays/recovery/confusion/web/teste-quarteirao/regiao1-torres-menu.css',
    'ops/pages-release/overlays/recovery/confusion/web/teste-quarteirao/regiao1-torres-ui.js',
    'ops/pages-release/overlays/recovery/confusion/web/teste-quarteirao/regiao1-vfx.js',
    'ops/pages-release/recovery-files.json.gz.b64',
    'ops/pages-release/release-lock.json',
    'ops/pages-release/build-lab-pages.py',
    'ops/pages-release/overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-perf-mobile.js',
    'ops/pages-release/overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-poses.js',
    'ops/pages-release/overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-torres-ui.js',
    'ops/pages-release/overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-vfx.js',
}
# This reviewed code revision layers the diamond guard onto the same R2 facade.
LAB_OVERLAYS = {
    'confusion/web/teste-quarteirao/regiao1-perf-mobile.js': (
        '8b498d8a924d506c350ee79a9a07d731f1210098ac729fddbd03ad5ff53915b7',
        'overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-perf-mobile.js',
        '023198b836503d47f08be51b867d0a93b7f709f6e27bef45477c3ab82954b610',
    ),
    'confusion/web/teste-quarteirao/regiao1-torres-ui.js': (
        '081268c87dd7824ef1e0c5024cce89897836d65d839a74d15b35a5674e531c4c',
        'overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-torres-ui.js',
        '6022a79cdc1612e76afcabec368715efa65bf6cbe67d4a5ec7a48201a644b16b',
    ),
    # Nebulimperatriz: idle/idle-escudo tenta de novo após falha (PR 788). Mesma camada R2 da cópia candidata.
    'confusion/web/teste-quarteirao/regiao1-poses.js': (
        '53bb0032635d6225d6c9d14d114b42971f3e289ec6181b3e8dc7a8019b4ef391',
        'overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-poses.js',
        'dbad290cdd701eac93c2cad5bc6fb9cdf3de01df8714e738530a74843399559f',
    ),
    # Nebulimperatriz: H1-H3 no lugar do idle, suprema na tela (PR 695). Mesma camada R2 da cópia candidata.
    'confusion/web/teste-quarteirao/regiao1-vfx.js': (
        '526400c8a0204962db1f409830890546ac513deb62f3c8c77ce3742a49911090',
        'overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-vfx.js',
        'bf1df33bb56ef5bd1331db10fb7f5cffcc8e2352a8e81bb9759c9183c1b95e6e',
    ),
}
DEV = {'package.json','package-lock.json'}
CODE = {'.js','.mjs','.css','.html','.json'}
ROOT = Path(__file__).resolve().parent
def sha(data):
    return hashlib.sha256(data).hexdigest()
def require(ok, message):
    if not ok:
        raise SystemExit('STOP: ' + message)
def dev_only(path):
    return path in DEV or path.startswith('tests/') or path.startswith('scripts/') or path.endswith('.test.mjs')
def allowed_code(path):
    p=Path(path)
    return (
      (path in {'index.html','piloto.html'} or path.startswith('confusion/web/'))
      and p.suffix in CODE
      and all(not q.startswith('.') for q in p.parts)
      and not p.is_absolute()
    )
def build(source, event, output):
    def git(*args):
        return subprocess.check_output(['git','-C',str(source),*args])
    require(bool(re.fullmatch('[0-9a-f]{40}', event)), 'invalid event SHA')
    require(git('rev-parse','HEAD').decode().strip()==event, 'checkout is not event SHA')
    lock=json.loads((ROOT/'release-lock.json').read_bytes())
    require(lock['source_sha']==BASE and lock['final_candidate_review_evidence_sha256']==EVIDENCE,'baseline/evidence changed')
    transport=(ROOT/'candidate-files.json.gz.b64').read_bytes()
    require(sha(transport)==TRANSPORT,'candidate transport differs from reviewed asset pin')
    raw=gzip.decompress(base64.b64decode(transport.strip(),validate=True))
    require(sha(raw)==MANIFEST,'candidate manifest differs from reviewed asset pin')
    rows={r['path']:r for r in json.loads(raw)}
    require(len(rows)==2693,'unexpected baseline count')

    # Compare trees, not working files. All existing omissions remain identical; any known
    # copied/replaced media, omitted legacy media, or an unclassified path stops the build.
    tokens=git('diff','--name-status','--no-renames','-z',BASE,event).split(b'\0')
    require(tokens.pop()==b'' and len(tokens)%2==0, 'unexpected diff format')
    changed=set()
    for status, name in zip(tokens[::2],tokens[1::2]):
        path=name.decode()
        if path in CONTROL:
            continue
        if path in rows:
            require('overlay' not in rows[path] or path in LAB_OVERLAYS,f'overlay source changed; rebase and review: {path}')
            if path == 'package.json':
                prev=json.loads(git('show',f'{BASE}:package.json'))
                now=json.loads(git('show',f'{event}:package.json'))
                prev_test=prev['scripts'].pop('test',None)
                now_test=now['scripts'].pop('test',None)
                require(status==b'M' and isinstance(prev_test,str) and isinstance(now_test,str)
                        and prev==now,'packaged package.json change is not confined to the test command')
            else:
                require(status==b'M' and allowed_code(path),f'packaged media/path deletion changed: {path}')
            changed.add(path)
            continue
        if dev_only(path):
            continue
        # Existing omitted paths cannot newly enter; unknown new source requires explicit classification.
        require(status==b'A' and allowed_code(path),f'new media or existing exclusion changed: {path}')
        # Only allow code modules/CSS as implicit new runtime sources, never SVG/media/JSON.
        require(Path(path).suffix in {'.js','.mjs','.css'},f'new content requires review: {path}')
        rows[path]={'path':path}
        changed.add(path)
    # Avoid accidentally letting runtime JS become an unmanaged URL resolver: flag newly
    # introduced literal external media URLs; full representative runtime tests still matter.
    url=re.compile(rb'https?://[^\s\x27"<>]+\.(?:png|jpe?g|webp|svg|webm|mp4|ogg|mp3)(?:[?#][^\s\x27"<>]*)?',re.I)
    for path in sorted(changed):
        diff=git('diff','--no-ext-diff','--unified=0',BASE,event,'--',path)
        require(not any(url.search(line[1:]) for line in diff.splitlines() if line.startswith(b'+') and not line.startswith(b'+++')),f'new external media reference requires review: {path}')
    if output:
        output.mkdir()
    byte_count=0
    identity=[]
    proc=subprocess.Popen(['git','-C',str(source),'cat-file','--batch'],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
    with proc:
        for path,row in sorted(rows.items()):
            p=Path(path)
            require(not p.is_absolute() and all(not n.startswith('.') for n in p.parts),f'unsafe path: {path}')
            if 'overlay' in row and path in changed:
                source_sha, overlay_path, overlay_sha = LAB_OVERLAYS[path]
                require(sha(git('show',f'{event}:{path}'))==source_sha,f'reviewed code overlay source drifted: {path}')
                ov=ROOT/overlay_path
                data=ov.read_bytes()
                require(not ov.is_symlink() and sha(data)==overlay_sha,f'reviewed code overlay drifted: {path}')
            elif 'overlay' in row:
                ov=ROOT/row['overlay']
                data=ov.read_bytes()
                require(not ov.is_symlink(),f'overlay symlink: {path}')
            else:
                # Verify mode to avoid materializing symlinks, even if blob contents hash.
                mode=git('ls-tree',event,'--',path).split(b' ',1)[0] if path in changed else b'100644'
                require(mode in {b'100644',b'100755'},f'unsupported object mode: {path}')
                proc.stdin.write(f'{event}:{path}\n'.encode());proc.stdin.flush()
                oid,kind,n=proc.stdout.readline().decode().split()
                require(kind=='blob',f'not a blob: {path}')
                data=proc.stdout.read(int(n))
                require(proc.stdout.read(1)==b'\n',f'truncated Git blob: {path}')
                if path not in changed:
                    require(oid==row['git_blob_sha1'],f'baseline blob changed: {path}')
            h=sha(data)
            if path not in changed:
                require(len(data)==row['bytes'] and h==row['sha256'],f'baseline bytes changed: {path}')
            identity.append([path,len(data),h])
            byte_count+=len(data)
            if output:
                f=output/p
                f.parent.mkdir(parents=True,exist_ok=True)
                with f.open('xb') as o:o.write(data)
        proc.stdin.close()
        require(proc.wait()==0,'git blob reader failed')
    require(byte_count<=950_000_000,'raw candidate budget exceeded')
    print(json.dumps({'source':event,'media_baseline':BASE,'files':len(rows),'bytes':byte_count,'changed_code':sorted(changed),'inventory_sha256':sha(json.dumps(identity,separators=(',',':')).encode())}))
def main():
    p=argparse.ArgumentParser()
    p.add_argument('--source',type=Path,required=True)
    p.add_argument('--event',required=True)
    p.add_argument('--output',type=Path)
    a=p.parse_args()
    build(a.source,a.event,a.output)
if __name__=='__main__':
    main()
