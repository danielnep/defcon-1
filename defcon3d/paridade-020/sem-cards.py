from pathlib import Path
import shutil,sys
root=Path(__file__).resolve().parent;d=Path(sys.argv[1]);shutil.copyfile(root/'sem-cards.css',d/'sem-cards.css')
p=d/'index.html';s=p.read_text();s=s.replace('</head>','<link rel="stylesheet" href="./sem-cards.css"></head>',1)
import re
icons=['⌁','∞','△','◇']
def new(m):
 k=new.i;new.i+=1
 return m.group(1)+'<span class="mode-glyph" aria-hidden="true">'+icons[k]+'</span><span>'+m.group(2)+'</span></button>'
new.i=0
s=re.sub(r'(<button id="(?:campaign-mode|endless-mode|flight-mode|duel-mode)"[^>]*>)<span>(.*?)<small>.*?</small></span><b[^>]*>.*?</b></button>',new,s);assert new.i==4;p.write_text(s)
p=d/'orbital-style.mjs';s=p.read_text().replace('visualCards','visualRows').replace('orbital-cards','orbital-control-list').replace('orbital-card','orbital-control-line').replace('const cards =','const rows =').replace("cards.join","rows.join");p.write_text(s)
p=d/'app.mjs';s=p.read_text().replace('visualCards','visualRows').replace('bindVisualCards','bindVisualRows').replace('manual-grid','manual-list').replace('manual-card','manual-row');p.write_text(s)

