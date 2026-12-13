"""Apply to an isolated Defesa-legível-033 runtime, never to a live webroot."""
import hashlib, json, subprocess, sys
from pathlib import Path

root = Path(sys.argv[1]).resolve()
assets = Path(__file__).resolve().parent
manifest = json.loads((assets / "sha256.json").read_text())
hash_of = lambda data: hashlib.sha256(data).hexdigest()
staged = {}
for name, (before, after) in manifest.items():
    f = root / name
    if hash_of(f.read_bytes()) != before:
        raise SystemExit(f"Invalid source hash for {name}")
    out = subprocess.run(
        ["patch", "--batch", "--forward", "--output=-", str(f), str(assets / (name + ".patch"))],
        check=True, capture_output=True,
    ).stdout
    if hash_of(out) != after:
        raise SystemExit(f"Wrong result for {name}")
    staged[f] = out
for f, data in staged.items():
    tmp = f.with_suffix(".staged")
    tmp.write_bytes(data)
    tmp.replace(f)

import shutil
shutil.copyfile(assets / 'orbital-signals.mjs', root / 'orbital-signals.mjs')
