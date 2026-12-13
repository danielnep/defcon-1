import urllib.request,urllib.parse,re,html,csv,concurrent.futures,datetime,collections,time
domain='https://play.google.com'
opts={'hl':'pt_BR','gl':'BR'}
terms=['space shooter','tiro espacial','bullet hell','arcade shooter','survival roguelike','shmup']
def get(path,params):
 with urllib.request.urlopen(domain+path+'?'+urllib.parse.urlencode({**params,**opts}),timeout=14) as r:
  return r.read().decode('utf-8','replace')
def term(q):
 s=get('/store/search',{'q':q,'c':'apps'})
 return list(dict.fromkeys(re.findall(r'/store/apps/details\?id=([A-Za-z0-9_.]+)',s)))
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
 pools=dict(zip(terms,ex.map(term,terms)))
seen=set(); candidates=[]
for k in range(max(map(len,pools.values()))):
 for q in terms:
  if k>=len(pools[q]):continue
  app=pools[q][k]
  if app not in seen and not re.search(r'hentai|adultonly|casino|slotgame',app,re.I):
   seen.add(app);candidates.append((q,app))
def details(pair):
 q,app=pair
 try:
  s=get('/store/apps/details',{'id':app})
 except (OSError,ValueError) as e:
  return None
 titles=re.search(r'<meta\b[^>]*(?:property|name)="og:title"[^>]*content="([^"]+)"',s) or re.search(r'<title[^>]*>([^<]+)</title>',s)
 if not titles:return None
 title=html.unescape(titles[1]).strip()
 if title in ('Google Play','Aplicativos Android no Google Play'):return None
 # Only badges from the app's visible header, not related app cards or reviews.
 badge_block=re.search(r'<div class="ulKokd">(.*?)</div></div>',s,re.S)
 hdr=badge_block[1] if badge_block else ''
 ads=bool(re.search(r'Contém anúncios|Contains ads',hdr,re.I))
 iap=bool(re.search(r'Compras no app|In-app purchases|Compras na aplicação',hdr,re.I))
 return [q,app,title,'sim' if ads else 'não exibido','sim' if iap else 'não exibido','https://play.google.com/store/apps/details?'+urllib.parse.urlencode({'id':app,**opts})]
rows=[]
for off in range(0,min(len(candidates),150),16):
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
  rows.extend(r for r in ex.map(details,candidates[off:off+16]) if r)
 if len(rows)>=100:break
 time.sleep(.35)
rows=rows[:100]
with open('docs/research/iris-amostra-google-play-br.csv','w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['busca','id_google_play','jogo','rotulo_anuncios','rotulo_compras_no_app','url_oficial_brasil']);w.writerows(rows)
print(datetime.datetime.now(datetime.timezone.utc).isoformat(),len(rows),'IDs únicos',len({x[1] for x in rows}))
print('por consultas',collections.Counter(x[0] for x in rows))
print('rotulos',collections.Counter((x[3],x[4]) for x in rows))
print('exemplos',[(x[2],x[3],x[4],x[5]) for x in rows[:10]])
assert len(rows)==100
