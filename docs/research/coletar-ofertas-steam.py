import re,urllib.request,urllib.parse,json,csv,html,datetime,statistics,collections
out='docs/research/iris-ofertas-steam-br.csv'; rows=[];seen=set()
groups={'cosmeticos':['cosmetic pack','skin pack'],'armas':['weapon pack','weapon skin','arsenal pack'],'apoio_deluxe':['supporter pack','deluxe upgrade'],'espacial':['ship pack','starship','space']}
def plain(x):return ' '.join(html.unescape(re.sub(r'<[^>]+>',' ',x)).split())
def value(block,cls):
 m=re.search(r'<(?:div|span)\b[^>]*class="[^"]*\b'+cls+r'\b[^"]*"[^>]*>([^<]+)</(?:div|span)>',block)
 return plain(m.group(1)) if m else ''
def money(s):
 m=re.search(r'R\$\s*([\d.]+),([\d]{2})',s)
 return int(m[1].replace('.',''))*100+int(m[2]) if m else None
for group,terms in groups.items():
 hit=0
 for term in terms:
  for start in (0,45):
   q={'query':'','start':start,'count':45,'term':term,'category1':21,'cc':'br','l':'brazilian','infinite':1}
   url='https://store.steampowered.com/search/results/?'+urllib.parse.urlencode(q)
   with urllib.request.urlopen(url,timeout=12) as resp:s=json.load(resp)['results_html']
   for section in re.findall(r'<a\b[^>]*class="search_result_row[^"]*"[^>]*>.*?</a>',s,re.S):
    mid=re.search(r'data-ds-itemkey="App_(\d+)"',section)
    title=value(section,'title');day=value(section,'search_released')
    if not mid or not title or not re.search(r'\b202[56]\b',day) or re.search(r'\bNSFW\b|hentai|erotic|lust|adult pack|FreshWomen|sex game',title,re.I):continue
    key=mid[1]
    if key in seen:continue
    final=money(value(section,'discount_final_price'))
    if final is None or final<=0:continue
    orig=money(value(section,'discount_original_price'));disc=re.search(r'data-discount="(\d+)"',section);pct=int(disc[1]) if disc else 0
    if pct and (orig is None or orig<=final):continue
    seen.add(key);rows.append([group,term,title,day,pct,orig if orig else final,final,'https://store.steampowered.com/app/'+key+'/']);hit+=1
    if hit>=25:break
   if hit>=25:break
  if hit>=25:break
with open(out,'w',newline='',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['grupo','busca','oferta','data_listada','desconto_pct','preco_lista_centavos_BRL','preco_exibido_centavos_BRL','url_oficial']);w.writerows(rows)
print(datetime.datetime.now(datetime.timezone.utc).isoformat(),len(rows),'unique',len(seen))
for g in groups:
 a=[r for r in rows if r[0]==g];d=[r for r in a if r[4]]
 print(g,len(a),'promo',len(d),'mediana_atual',statistics.median([r[6] for r in a]) if a else None,'mediana_pct',statistics.median([r[4] for r in d]) if d else None)
 print(' exemplos:',[(r[2],r[4],r[6],r[7]) for r in a[:2]])
d=[r for r in rows if r[4]];print('TOTAL PROMO',len(d),'media pct',statistics.median([r[4] for r in d]) if d else None,'faixas',collections.Counter(r[4] for r in d));assert len(rows)==100
