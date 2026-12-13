"""Converte o mapa original NASA e prepara máscara de nuvens original, uma vez."""
import sys
import numpy as np
from PIL import Image
rng=np.random.default_rng(269)
w,h=1024,512
field=np.zeros((h,w),np.float32)
for x,y,amp in [(15,9,.54),(43,19,.29),(113,53,.17)]:
 a=rng.integers(0,256,(y,x),dtype=np.uint8)
 ext=np.concatenate((a[:,-2:],a,a[:,:2]),axis=1)
 im=Image.fromarray(ext).resize((w+4*(w//x),h),Image.Resampling.BICUBIC)
 field+=np.asarray(im,dtype=np.float32)[:,2*(w//x):2*(w//x)+w]*amp/255
lat=np.linspace(-np.pi/2,np.pi/2,h,dtype=np.float32)[:,None]
alpha=np.clip((field-.54+.045*np.cos(5*lat))/.35,0,.54)[...,None]
p=np.asarray(Image.open(sys.argv[1]).convert("RGB").resize((w,h),Image.Resampling.LANCZOS),dtype=np.float32)
tex=p*(1-alpha)+np.array([187,207,222])*alpha
Image.fromarray(np.uint8(np.clip(tex,0,255))).save(sys.argv[2],quality=80,method=6)
