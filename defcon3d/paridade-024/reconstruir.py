"""Use a dist extraída da revisão fdacb8d, em pasta isolada."""
from pathlib import Path
import hashlib,json,subprocess,sys,tarfile
p=Path(sys.argv[1]); root=Path(__file__).resolve().parent
assert p.is_dir()
meta=json.loads((root/'baseline-023.json').read_text())
with tarfile.open(root/'delta-023.tar.gz') as t:
 assert sorted(x.name for x in t.getmembers())==meta['changed_files']
 t.extractall(p,filter='data')
assert all(hashlib.sha256((p/x).read_bytes()).hexdigest()==h for x,h in meta['files'].items())
subprocess.run([sys.executable,str(root/'aplicar.py'),str(p)],check=True)
