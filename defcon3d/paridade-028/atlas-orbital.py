"""Orthographic rotation atlas from the project's already credited NASA image.
Pillow and NumPy are build-only. No browser dependency or external request.
"""
from PIL import Image
import numpy as np
import sys

source=np.asarray(Image.open(sys.argv[1]).convert("RGB"),dtype=np.float32)/255
rows,cols=15,12
tile,r=176,72
yy,xx=np.mgrid[0:tile,0:tile];x=(xx+.5-tile/2)/r;y=(yy+.5-tile/2)/r
rho=np.sqrt(x*x+y*y);z=np.sqrt(np.maximum(0,1-rho*rho))
tilt=np.deg2rad(-23.4)
u=x*np.cos(tilt)+y*np.sin(tilt);v=-x*np.sin(tilt)+y*np.cos(tilt)
lat=np.arcsin(np.clip(-v,-1,1));lon=np.arctan2(u,z)
n,m=source.shape[:2]
py=np.clip(np.round((.5-lat/np.pi)*(n-1)).astype(int),0,n-1)
light=np.clip((-.58*x-.49*y+.65*z),0,1)
limb=(1-z)**2
lam=.33+.67*np.power(light,.68)
edge=np.clip((1-rho)*r+.5,0,1)
glow=.28*np.exp(-np.maximum(0,rho-1)*r/2.9)*(rho>1)*(rho<1.13)
cols_color=np.array([.23,.52,.96])
atlas=np.zeros((rows*tile,cols*tile,4),dtype=np.uint8)
for frame in range(rows*cols):
 shift=-.23+frame/(rows*cols)*2*np.pi
 px=np.round(((lon+shift+np.pi)%(2*np.pi))/(2*np.pi)*(m-1)).astype(int)
 rgb=np.clip(source[py,px]*lam[...,None]+cols_color*limb[...,None]*.15,0,1)
 rgb=np.where((edge>0)[...,None],rgb,cols_color)
 rgba=np.dstack((rgb,np.maximum(edge,glow)))
 cy,cx=divmod(frame,cols);atlas[cy*tile:(cy+1)*tile,cx*tile:(cx+1)*tile]=np.round(rgba*255)
Image.fromarray(atlas,'RGBA').save(sys.argv[2],quality=77,method=5)
