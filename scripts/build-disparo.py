import array, base64, math, random, struct, sys, wave
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
HZ=48000; DUR=.124; N=round(HZ*DUR)
def design():
    rng=random.Random(70077); out=[]
    lo=body=edge=air=ground=0.
    c=[1-math.exp(-2*math.pi*f/HZ) for f in (320,1120,3200,5100,145)]
    for i in range(N):
        t=i/HZ; w=rng.uniform(-1,1)
        lo+=c[0]*(w-lo); body+=c[1]*(w-body); edge+=c[2]*(w-edge)
        air+=c[3]*(w-air); ground+=c[4]*(w-ground)
        end=max(0,min(1,(DUR-t)/.020))**2
        transient=.82*(edge-body)*(1-math.exp(-t/.0006))*math.exp(-t/.012)
        airp=.22*(air-edge)*(1-math.exp(-t/.0017))*math.exp(-t/.030)
        pressure=(.58*(body-lo)+.52*ground+.14*math.sin(2*math.pi*82*t)+.039*math.sin(2*math.pi*163*t+.22))*(1-math.exp(-t/.0018))*math.exp(-t/.031)
        resonant=.057*(math.sin(2*math.pi*387*t)+.31*math.sin(2*math.pi*569*t))*(1-math.exp(-t/.004))*math.exp(-t/.020)
        out.append((transient+airp+pressure+resonant)*end)
    gain=.56/max(map(abs,out))
    return [max(-32767,min(32767,round(v*gain*32767))) for v in out]
def write_wav(path, samples):
    with wave.open(str(path),'wb') as w:
        w.setparams((1,2,HZ,0,'NONE','not compressed'))
        w.writeframes(struct.pack('<%dh'%len(samples),*samples))
def rms(values): return math.sqrt(sum(v*v for v in values)/len(values))
new=design()
dest=ROOT/'dist/pulse-data.mjs'
old=dest.read_text()
if len(sys.argv)>1:
    import re
    prev=re.search(r'pcm\s*=\s*[\x27\x22]([^\x27\x22]+)',old)
    path=Path(sys.argv[1]);path.mkdir(parents=True,exist_ok=True)
    write_wav(path/'Disparo-124ms.wav',new)
    if prev:
        raw=base64.b64decode(prev.group(1)); source=list(struct.unpack('<%dh'%(len(raw)//2),raw))
        def equalize(x):
            gain=min(3900/rms(x),.85*32767/max(map(abs,x)))
            return [round(s*gain) for s in x]
        def burst(x):
            frame=round(.15*HZ); seq=[0]*(frame*4+len(x))
            for i in range(5):
                for j,s in enumerate(x): seq[i*frame+j]+=s
            peak=max(map(abs,seq)); mul=min(1,.92*32767/peak)
            return [round(x*mul) for x in seq]
        a,b=equalize(source),equalize(new); gap=[0]*round(.42*HZ)
        write_wav(path/'DEFCON1-disparo-antes-depois.wav',a+gap+b+gap+burst(a)+gap+burst(b))
encoded=base64.b64encode(struct.pack('<%dh'%len(new),*new)).decode('ascii')
dest.write_text('// DEFCON1: transiente de energia, gerado por scripts/build-disparo.py.\nexport const rate=48000;\nexport const pcm='+repr(encoded)+';\n')

