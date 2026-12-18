"""Publish the newest Lab code against exactly one previously reviewed media inventory."""
import argparse
import base64
import gzip
import hashlib
from http.client import HTTPException
import json
from pathlib import Path
import re
import subprocess
from urllib.error import URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

BASE = 'c891e22f0f7811af240b52d099b13d271d16cc8b'
MANIFEST = 'cf9ec6abad0fa86dae1ddb281d98800bf875b24930d627abe94f11e62f4cceba'
EVIDENCE = '80cc05cf2641f8ca0810f12c05e0b8b9846c73c2025293a67da37c6d6cb3f497'
TRANSPORT = '5916c3d9891908a7611eda093a3d60feb36906c215695b2fc3a182cf152dcaea'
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
        '1c756df21155b752e8f9c8bfdf5e437bc0045bc5c2e1739c49c00915b01be985',
        'overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-perf-mobile.js',
        '7dbb0fac1e2dab019975e0ac5e7ea1fc558c8b567ef4746573bfecc02ef8e593',
    ),
    'confusion/web/teste-quarteirao/regiao1-torres-ui.js': (
        '719f43934a1f90dde9fa15a22e654af6c319881f1f5a33ce9972c4bc997cd65b',
        'overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-torres-ui.js',
        '4a78e29a6ac29d375ee8d342935319da95e46613b699bea530382792972815a5',
    ),
    # Nebulimperatriz: teto de falhas do idle expira e tenta de novo. Mesma camada R2 da cópia candidata.
    'confusion/web/teste-quarteirao/regiao1-poses.js': (
        '6be280c7a1f231c93ae7d145c75e919efbfd6706ac9b9652a5b0bcad322e7837',
        'overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-poses.js',
        '0885888de131f3ef11c28e57d027b7e7e83d2f1650589d73c7ff949923096fd2',
    ),
    # Nebulimperatriz: máscaras da H1, H2 e Suprema no quadro da arena. Mesma camada R2 da cópia candidata.
    'confusion/web/teste-quarteirao/regiao1-vfx.js': (
        '600540c535672b5c6d6e91b30988e3a0b077be303618d550017eeedffa1ac697',
        'overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-vfx.js',
        'd703958f40e45c9cab196cf585e00efda9eb12ad24e21ecab731b27899a952ad',
    ),
}
# Explicit release review of one versioned, content-pinned external object.
# Uploading a new object does not grant it access. Review a new record before use.
REVIEWED_EXTERNAL_MEDIA = {
    ('confusion/web/teste-quarteirao/regiao1-iniciais-visuais.js',
     b'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/brasinha-shiny-idle-20261216.webm'): (
        b'export const IDLE_SHINY_BRASINHA_R2 = ',
        5983735,
        '433e67dbfa43376475325025ff1c71e76341af3cc35095d6fe0703e44d49c138',
    ),
    # Gotalume Shiny F1: recorte sem o aro cinza nas chamas (17/12/2026).
    ('confusion/web/teste-quarteirao/regiao1-iniciais-visuais.js',
     b'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/gotalume-shiny-idle-20261217.webm'): (
        b'export const IDLE_SHINY_GOTALUME_R2 = ',
        822787,
        '3633a1278d356d3d13ce5f31faccf6fe483bded24788dc2c2ea1f01a068c5093',
    ),
    # Manguito e Hortinha F1 (Vale): recorte do Vassago com a borda descontaminada,
    # sem o fundo e o contorno cinza (18/12/2026).
    ('confusion/web/teste-quarteirao/regiao1-iniciais-visuais.js',
     b'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/manguito-idle-20261218.webm'): (
        b'export const IDLE_MANGUITO_R2 = ',
        362829,
        '8592375bf8d1d2a5b068ae7d1f5d47063dc2278442b13900b6d25be175bdb1e3',
    ),
    ('confusion/web/teste-quarteirao/regiao1-iniciais-visuais.js',
     b'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/hortinha-idle-20261218.webm'): (
        b'export const IDLE_HORTINHA_R2 = ',
        415984,
        '74cbe9027a66752b31a14dd5f9e7025a8f5cce6cacc3e2bf0fd9674420e5c05f',
    ),
}
MEDIA_URL = re.compile(rb'https?://[^\s\x27"<>]+\.(?:png|jpe?g|webp|svg|webm|mp4|ogg|mp3)(?:[?#][^\s\x27"<>]*)?', re.I)
PAGES_ORIGIN = 'https://dioh-cpu.github.io'
# Cloudflare R2 answers 403 to the default Python-urllib User-Agent, so the
# release check names itself; the bytes, type, CORS and size checks stay the same.
RELEASE_CHECK_UA = 'psyworld-lab-release-check/1'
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
class NoMediaRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def approved_external_media(path, diff, reviewed):
    for change in diff.splitlines():
        if not change.startswith(b'+') or change.startswith(b'+++'):
            continue
        line = change[1:]
        for url in MEDIA_URL.findall(line):
            key = (path, url)
            entry = REVIEWED_EXTERNAL_MEDIA.get(key)
            require(entry and key not in reviewed and line == entry[0] + b"'" + url + b"';",
                    f'new external media reference requires review: {path}')
            reviewed.add(key)

def verify_reviewed_media(path, url):
    _, expected_size, expected_sha = REVIEWED_EXTERNAL_MEDIA[path, url]
    req = Request(url.decode('ascii'), headers={'Origin': PAGES_ORIGIN, 'Accept-Encoding': 'identity',
                                             'User-Agent': RELEASE_CHECK_UA})
    try:
        with build_opener(NoMediaRedirect()).open(req, timeout=10) as response:
            require(response.status == 200 and response.geturl() == req.full_url,
                    f'reviewed external media response changed: {path}')
            require(response.headers.get_content_type() == 'video/webm'
                    and response.headers.get('Access-Control-Allow-Origin') in {PAGES_ORIGIN, '*'},
                    f'reviewed external media type or CORS changed: {path}')
            data = response.read(expected_size + 1)
    except (OSError, URLError, HTTPException) as exc:
        raise SystemExit(f'STOP: reviewed external media unavailable: {path} ({type(exc).__name__})') from exc
    require(len(data) == expected_size and sha(data) == expected_sha,
            f'reviewed external media bytes changed: {path}')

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
    require(len(rows)==2710,'unexpected baseline count')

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
    # Scan the exact code diff. An unrelated URL, even at the same host or
    # declaration, still requires review. If no approved reference is used,
    # publishing is offline as before. A referenced object must match its pin.
    reviewed_external = set()
    for path in sorted(changed):
        diff = git('diff','--no-ext-diff','--unified=0',BASE,event,'--',path)
        approved_external_media(path, diff, reviewed_external)
    for path, url in sorted(reviewed_external):
        verify_reviewed_media(path, url)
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
