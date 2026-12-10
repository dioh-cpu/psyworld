"""Accept only the latest reviewed, single-parent Lab packaging envelope; print source pin."""
import json
import re
import subprocess
import sys
from pathlib import Path

root, event_sha = sys.argv[1:]
root = Path(root)
lock = json.loads((root / 'ops/pages-release/release-lock.json').read_text())
pin = lock['source_sha']
assert lock['schema'] == 1 and lock['deploy_enabled'] is False
assert pin == lock['live_lab_head_at_draft'] and re.fullmatch('[0-9a-f]{40}', pin)
def git(*args):
    return subprocess.check_output(['git', '-C', str(root), *args])
assert git('rev-parse', 'HEAD').decode().strip() == event_sha
# Read raw commit headers: shallow grafts must not conceal an extra parent.
parents = [line.split()[1].decode() for line in git('cat-file', 'commit', event_sha).split(b'\n\n', 1)[0].splitlines() if line.startswith(b'parent ')]
assert parents == [pin], f'Lab release envelope must have exactly the pinned source parent; got {parents!r}'
files = git('diff', '--no-renames', '--name-only', '-z', pin, event_sha).decode().strip('\0').split('\0')
assert files and all(p == '.github/workflows/pages-release.yml' or p.startswith('ops/pages-release/') for p in files), f'Packaging envelope includes source changes: {files!r}'
print(pin)
