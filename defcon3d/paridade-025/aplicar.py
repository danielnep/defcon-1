"""Apply the 025 alert-only patch to an isolated, verified 024 runtime."""
from pathlib import Path
import hashlib
import subprocess
import sys

repo = Path(__file__).resolve().parent
target = Path(sys.argv[1]).resolve()
doc = target / "live-notice.mjs"
before, after = (repo / "sha256-live-notice.txt").read_text().splitlines()
previous = doc.read_bytes()
if hashlib.sha256(previous).hexdigest() != before:
    raise SystemExit("Wrong baseline: expected untouched 024 live-notice.mjs")
replacement = subprocess.run(
    ["patch", "--batch", "--forward", "--output=-", str(doc), str(repo / "alerta-base.patch")],
    check=True, capture_output=True,
).stdout
if hashlib.sha256(replacement).hexdigest() != after:
    raise SystemExit("Patch output hash mismatch")
tmp = doc.with_suffix(".stage")
tmp.write_bytes(replacement)
tmp.replace(doc)
