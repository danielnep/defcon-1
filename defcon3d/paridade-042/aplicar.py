"""Apply to an isolated Radar-041 runtime, never to a live webroot."""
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

# Os masters são distribuídos pelo repositório privado, não por este patch público.
from shutil import copyfile
masters = Path(sys.argv[2]).resolve()
expected = {
    'DEFCON1_Pulse_Drive.ogg': '097f01ab0a53a6d7ea808bd7c79753fb1df948deb77aa472683f817478961993',
    'DEFCON1_Gravity_Break.ogg': '54049dca504ec1dcfa01662ec57420498e9e4e6e1ea58d1eb5a797ffe1c33fd1',
}
for name, value in expected.items():
    if hash_of((masters/name).read_bytes()) != value:
        raise SystemExit('Master não corresponde ao aprovado para a prévia: ' + name)
(root/'music').mkdir(exist_ok=True)
for name in expected:
    copyfile(masters/name,root/'music'/name)
copyfile(assets/'adaptive-score.mjs',root/'adaptive-score.mjs')
