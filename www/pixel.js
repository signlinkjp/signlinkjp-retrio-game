/* RETRIO original pixel-photo conversion, pure code shared with unit tests. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.RetroPixel=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const MODES=['rgb332','retro16','green','mono','amber','color'];
 const retro16=[[20,18,27],[62,42,60],[102,58,70],[154,78,80],[216,112,89],[247,177,119],[255,232,176],[245,245,229],[48,54,78],[66,89,127],[90,142,181],[129,196,202],[51,69,54],[78,115,73],[122,171,77],[199,218,126]];
 const green=[[15,37,21],[55,84,41],[122,155,70],[211,233,149]];
 const mono=[[18,19,24],[80,83,87],[166,171,174],[244,243,231]];
 const amber=[[29,17,23],[104,53,28],[193,111,35],[255,213,121]];
 const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 const clamp=v=>Math.max(0,Math.min(255,v));
 const levels=(v,n)=>Math.round(Math.round(clamp(v)/255*(n-1))*255/(n-1));
 function sizes(width,height,longSide=160,maxOutput=1536){
   if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1)throw new TypeError('invalid image size');
   const allowed=[64,96,160,240,320];
   if(!allowed.includes(longSide))longSide=160;
   const ratio=Math.min(1,longSide/Math.max(width,height));
   const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
   const scale=Math.max(1,Math.floor(maxOutput/Math.max(w,h)));
   return {w,h,scale,outW:w*scale,outH:h*scale};
 }
 function nearest(r,g,b,p){let best=p[0],dist=Infinity;for(const col of p){const d=(r-col[0])**2*.299+(g-col[1])**2*.587+(b-col[2])**2*.114;if(d<dist){dist=d;best=col}}return best}
 function quantize(data,w,h,mode='rgb332',dither=false){
   if(!(data instanceof Uint8ClampedArray)||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||data.length!==w*h*4)throw new TypeError('invalid image buffer');
   if(!MODES.includes(mode))mode='rgb332';
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const i=(y*w+x)*4;
     const offset=dither?(bayer[(y%4)*4+x%4]-7.5)*3.8:0;
     // Composite transparent imports onto warm dark backing; captured frames are opaque.
     const a=data[i+3]/255,r=clamp(data[i]*a+17*(1-a)+offset),g=clamp(data[i+1]*a+15*(1-a)+offset),b=clamp(data[i+2]*a+23*(1-a)+offset);
     let c;
     if(mode==='rgb332')c=[levels(r,8),levels(g,8),levels(b,4)];
     else if(mode==='retro16')c=nearest(r,g,b,retro16);
     else if(mode==='color')c=[Math.round(r),Math.round(g),Math.round(b)];
     else{const palette=mode==='green'?green:mode==='mono'?mono:amber;const i=Math.max(0,Math.min(3,Math.round((.299*r+.587*g+.114*b)/255*3)));c=palette[i]}
     data[i]=c[0];data[i+1]=c[1];data[i+2]=c[2];data[i+3]=255;
   }
   return data;
 }
 return {MODES,sizes,quantize};
});
