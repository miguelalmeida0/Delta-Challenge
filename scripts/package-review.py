"""Package an immutable local review snapshot, including private synthetic data, never credentials."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from datetime import datetime, timezone
import zipfile

root = Path(__file__).resolve().parents[1]
destination = root / (sys.argv[1] if len(sys.argv) > 1 else 'output/review')
destination.mkdir(parents=True, exist_ok=True)
archive = destination / 'ava-review.zip'
if archive.exists():
    raise SystemExit('Snapshot already exists. Choose a new output directory to preserve the existing review copy.')
tracked = subprocess.check_output(['git', 'ls-files', '-z'], cwd=root).decode().split('\0')
paths = {root / p for p in tracked if p}
paths.update(p for p in (root / 'data/raw').rglob('*') if p.is_file())
paths.add(root / 'data/network.json')
for folder in ['output/evaluation', 'output/verification']:
    paths.update(p for p in (root / folder).rglob('*') if p.is_file() and 'schema-probe' not in p.parts)
payload = {}
for path in sorted(paths):
    relative = path.relative_to(root).as_posix()
    if path.name.startswith('.env') and path.name != '.env.example':
        raise SystemExit('Credential file was selected; packaging refused.')
    if any(part in ['.git', 'node_modules', '.next'] for part in path.parts):
        raise SystemExit('Unexpected internal directory in snapshot.')
    payload[relative] = path.read_bytes()
manifest = {
    'createdAt': datetime.now(timezone.utc).isoformat(),
    'commit': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root).decode().strip(),
    'branch': subprocess.check_output(['git', 'branch', '--show-current'], cwd=root).decode().strip(),
    'private': True,
    'files': {name: hashlib.sha256(data).hexdigest() for name, data in payload.items()},
}
manifest_bytes = json.dumps(manifest, indent=2).encode()
with zipfile.ZipFile(archive, 'x', zipfile.ZIP_DEFLATED) as z:
    for name, data in payload.items():
        z.writestr(f'ava-network-search/{name}', data)
    z.writestr('ava-network-search/REVIEW-MANIFEST.json', manifest_bytes)
(destination / 'manifest.json').write_bytes(manifest_bytes)
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    for name, expected in manifest['files'].items():
        assert hashlib.sha256(z.read(f'ava-network-search/{name}')).hexdigest() == expected
print(json.dumps({'archive': str(archive), 'files': len(payload), 'bytes': archive.stat().st_size, 'commit': manifest['commit'], 'sha256': hashlib.sha256(archive.read_bytes()).hexdigest()}, indent=2))
