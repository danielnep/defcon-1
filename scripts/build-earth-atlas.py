"""Offline atlas renderer: NASA Earth Observatory Blue Marble Next Generation.
Run with source JPEG: python3 scripts/build-earth-atlas.py source.jpg dist/earth-rotation.webp
Requires NumPy and Pillow; these are build tools only.
"""
import sys
import numpy as np
from PIL import Image
tex=np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((1440,720)),dtype=np.float32)
n=176;r=72
Y,X=np.mgrid[:n,:n];x=(X+0.5-n/2)/r;y=-(Y+0.5-n/2)/r
rho=x*x+y*y;z=np.sqrt(np.maximum(0,1-rho));inside=rho<=1
tilt=np.deg2rad(23.4)
u=x*np.cos(tilt)+y*np.sin(tilt);v=-x*np.sin(tilt)+y*np.cos(tilt)
lat=np.arcsin(np.clip(v,-1,1));lon=np.arctan2(u,z)
light=np.clip(-.52*x+.43*y+.73*z,0,1)
shade=.12+.88*light
rim=np.clip(1-z,0,1)**4
atlas=Image.new('RGBA',(12*n,15*n))
for i in range(180):
 sx=((lon/(2*np.pi)+.5+i/180)%1*1440).astype(int)
 sy=np.clip((.5-lat/np.pi)*720,0,719).astype(int)
 rgb=tex[sy,sx].copy()
 ocean=(rgb[:,:,2]>rgb[:,:,0]*1.12)&(rgb[:,:,0]<40)&(rgb[:,:,1]<65)
 rgb[ocean]+=np.array([6,24,51])
 rgb=rgb*shade[:,:,None]+rim[:,:,None]*np.array([12,32,58])*light[:,:,None]
 rgba=np.zeros((n,n,4),dtype=np.uint8)
 rgba[:,:,:3]=np.clip(rgb,0,255).astype(np.uint8)
 rgba[:,:,3]=np.where(inside, np.clip((1-np.sqrt(rho))*r*255,0,255),0).astype(np.uint8)
 outer=(rho>1)&(rho<1.12**2)
 rgba[outer,:3]=[89,166,233]
 rgba[outer,3]=(np.exp(-(np.sqrt(rho[outer])-1)*43)*82*np.maximum(.15,light[outer])).astype(np.uint8)
 atlas.paste(Image.fromarray(rgba),(i%12*n,i//12*n))
atlas.save(sys.argv[2],'WEBP',quality=83,method=4)
