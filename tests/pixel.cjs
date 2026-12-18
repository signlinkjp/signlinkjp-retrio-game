'use strict';
const assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path'),P=require('../www/pixel.js');
const dims=P.sizes(4032,3024,160);
assert.deepEqual(dims,{w:160,h:120,scale:9,outW:1440,outH:1080});
assert.equal(P.sizes(3024,4032,320).h,320);
assert.equal(P.sizes(20,10,320).w,20);
assert.throws(()=>P.sizes(0,10));
assert.throws(()=>P.quantize(new Uint8ClampedArray(2),1,1));
const rgb=new Uint8ClampedArray([125,138,176,255,255,255,255,255,0,0,0,255]);
P.quantize(rgb,3,1,'rgb332');
assert.deepEqual(Array.from(rgb),[109,146,170,255,255,255,255,255,0,0,0,255]);
const modeCounts={rgb332:256,retro16:16,green:4,mono:4,amber:4,color:16777216};
for(const mode of P.MODES){
 const buf=new Uint8ClampedArray(4096*4);
 for(let i=0;i<4096;i++){buf[i*4]=(i*61)%256;buf[i*4+1]=(i*137+Math.floor(i/13))%256;buf[i*4+2]=(i*93+Math.floor(i/7))%256;buf[i*4+3]=i%3===0?80:255}
 P.quantize(buf,64,64,mode,true);
 const colors=new Set();
 for(let i=0;i<buf.length;i+=4){assert.equal(buf[i+3],255);colors.add(buf.slice(i,i+3).join(','))}
 assert(colors.size<=modeCounts[mode],mode+': '+colors.size);
}
const flat=new Uint8ClampedArray(16*4);for(let i=0;i<flat.length;i+=4){flat[i]=flat[i+1]=flat[i+2]=128;flat[i+3]=255}
const without=flat.slice();P.quantize(flat,4,4,'mono',true);P.quantize(without,4,4,'mono',false);assert.notDeepEqual(flat,without);
(async()=>{
 // Use original synthetic test chart, not a personal photo.
 const src=createCanvas(640,480),c=src.getContext('2d');
 const g=c.createLinearGradient(0,0,640,480);g.addColorStop(0,'#432b8f');g.addColorStop(.45,'#e8928b');g.addColorStop(1,'#497d92');c.fillStyle=g;c.fillRect(0,0,640,480);
 c.fillStyle='#ffcf71';c.beginPath();c.arc(420,137,52,0,Math.PI*2);c.fill();
 c.fillStyle='#343f65';c.beginPath();c.moveTo(0,290);c.lineTo(140,125);c.lineTo(250,280);c.lineTo(385,175);c.lineTo(640,295);c.lineTo(640,480);c.lineTo(0,480);c.fill();
 c.fillStyle='#478969';c.beginPath();c.moveTo(0,325);c.quadraticCurveTo(180,275,340,340);c.quadraticCurveTo(520,272,640,315);c.lineTo(640,480);c.lineTo(0,480);c.fill();
 c.fillStyle='#d6b28e';c.beginPath();c.moveTo(300,315);c.lineTo(184,480);c.lineTo(418,480);c.lineTo(335,315);c.fill();
 const outDir=path.resolve(__dirname,'../test-evidence');fs.mkdirSync(outDir,{recursive:true});
 const sheet=createCanvas(900,670),sc=sheet.getContext('2d');sc.fillStyle='#17151e';sc.fillRect(0,0,900,670);sc.fillStyle='#fbe5bb';sc.font='bold 29px sans-serif';sc.fillText('RETRIO PIXEL CAMERA  /  Filter test',25,40);sc.font='15px sans-serif';sc.fillText('Synthetic source • same 160-dot input • original pixel engine',25,65);
 const names=['RGB 332 / 8bit','RETRO 16','GREEN LCD','MONO','AMBER','NATURAL'];
 for(let k=0;k<P.MODES.length;k++){
  const mode=P.MODES[k],d=P.sizes(src.width,src.height,160),sm=createCanvas(d.w,d.h),s=sm.getContext('2d');s.drawImage(src,0,0,d.w,d.h);const im=s.getImageData(0,0,d.w,d.h);P.quantize(im.data,d.w,d.h,mode,true);s.putImageData(im,0,0);
  const out=createCanvas(d.outW,d.outH),o=out.getContext('2d');o.imageSmoothingEnabled=false;o.drawImage(sm,0,0,d.outW,d.outH);
  const png=out.toBuffer('image/png');assert(png.length>1000);const decoded=await loadImage(png);assert.equal(decoded.width,d.outW);assert.equal(decoded.height,d.outH);
  const px=o.getImageData(0,0,9,9).data;for(let i=4;i<px.length;i+=4)assert.deepEqual(Array.from(px.slice(i,i+4)),Array.from(px.slice(0,4)),'Nearest-neighbor pixel blocks');
  const x=25+(k%3)*288,y=96+Math.floor(k/3)*275;sc.imageSmoothingEnabled=false;sc.drawImage(sm,x,y,270,203);sc.fillStyle='#f5dcaa';sc.font='bold 16px sans-serif';sc.fillText(names[k],x,y+227);
 }
 fs.writeFileSync(path.join(outDir,'pixel-filter-test.png'),sheet.toBuffer('image/png'));
 console.log('PASS: bounds/portrait dimensions, RGB332 exact values, six palette limits, alpha compositing, dithering, 6 actual PNG encodes/decodes, nearest-neighbor blocks.');
})().catch(e=>{console.error(e);process.exit(1)})
