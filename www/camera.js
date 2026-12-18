/* RX PIXEL CAMERA + VIDEO TAPE. Local-only, no network/analytics. */
(function(){
 'use strict';
 const P=globalThis.RetroPixel;
 const lens=$('#rearLens'), rear=$('#rearChassis'), front=$('#chassis'), captureInput=$('#cameraCaptureFile'), importInput=$('#cameraImportFile');
 const MODE_NAMES={rgb332:'カラー8bit風',retro16:'昭和16色',green:'グリーンLCD',mono:'白黒4階調',amber:'アンバーCRT',color:'ナチュラルドット'};
 const SIZES=[[64,'粗め 64'],[96,'96'],[160,'標準 160'],[240,'細かめ 240'],[320,'超精細 320']];
 const MAX_PHOTOS=200,MAX_BYTES=100*1024*1024;
 let stream=null,epoch=0,view='',ui=null,raw=null,ready=null,renderVersion=0,savedId=null,saveBusy=false,urls=[],tapeDBPromise;
 let prefs={mode:'rgb332',size:160,dither:false};
 const safeId=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);

 function showRear(){front.hidden=true;rear.hidden=false;updateTapeCount()}
 function showFront(){front.hidden=false;rear.hidden=true}
 $('#frontButton').onclick=showFront;
 lens.onclick=()=>openCamera(true);
 $('#rearCameraButton').onclick=()=>openCamera(true);
 $('#rearTape').onclick=()=>openGallery();
 $('[data-tool="photo"]').onclick=()=>{showRear();notify('背面レンズまたは CAMERA ON で撮影を開始')};
 $('[data-tool="record"]').onclick=()=>openGallery();
 // Home on the front is unchanged; rear uses the same-position return affordance.
 $('#rearChassis').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();showFront()}});
 window.addEventListener('keydown',e=>{if(rear.hidden||panel.open||mode!=='home')return;if(['Escape','b','B'].includes(e.key)){e.stopImmediatePropagation();e.preventDefault();showFront();return}if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',' ','a','A','x','X','y','Y','w','W','s','S','d','D'].includes(e.key)){e.stopImmediatePropagation();if(!['Enter',' '].includes(e.key))e.preventDefault()}},true);
 function releaseStream(){
   epoch++;
   if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
   if(ui?.video){ui.video.pause();ui.video.srcObject=null;ui.video.hidden=true}
 }
 function releaseURLs(){for(const u of urls)URL.revokeObjectURL(u);urls=[]}
 function resetView(){
   releaseStream();releaseURLs();renderVersion++;raw=null;ready=null;savedId=null;ui=null;view='';saveBusy=false;
 }
 function cameraPanel(title,newView){
   resetView();view=newView;openPanel(title);panel.classList.add('camera-panel');
 }
 panel.addEventListener('close',()=>{if(panel.open)return;resetView();panel.classList.remove('camera-panel')});
 // Existing panels can be accessed after camera close; don't leave camera style or stream alive.
 new MutationObserver(()=>{if(view&&!panel.querySelector('[data-rx-camera]')){resetView();panel.classList.remove('camera-panel')}}).observe(body,{childList:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&view==='camera'){releaseStream();if(ui&&!raw){ui.standby.hidden=false;ui.led.textContent='STANDBY';ui.shutter.disabled=true;ui.live.disabled=false;ui.status.textContent='カメラを停止しました。再開を押してください。'}}});
 window.addEventListener('pagehide',releaseStream);

 function makeSelect(label,options,val,cb){
   const wrap=elem('label',label),s=document.createElement('select');
   options.forEach(([value,name])=>{const o=elem('option',name);o.value=String(value);s.append(o)});
   s.value=String(val);s.onchange=()=>cb(s.value);wrap.append(s);return wrap;
 }
 function openCamera(autoStart=false){
   cameraPanel('PIXEL CAMERA', 'camera');
   const grid=elem('div',undefined,'camera-grid');grid.dataset.rxCamera='camera';
   const preview=elem('div',undefined,'camera-preview'),video=document.createElement('video'),canvas=document.createElement('canvas'),standby=elem('div','背面カメラ または 写真を読み込む','camera-standby'),led=elem('div','STANDBY','camera-led');
   video.autoplay=true;video.playsInline=true;video.muted=true;video.hidden=true;canvas.hidden=true;preview.append(standby,video,canvas,led);
   const controls=elem('div',undefined,'camera-controls');
   const fmt=makeSelect('写真の色',Object.entries(MODE_NAMES),prefs.mode,v=>{prefs.mode=v;if(raw)renderPhoto()});
   const size=makeSelect('ドット密度（長辺）',SIZES,prefs.size,v=>{prefs.size=Number(v);if(raw)renderPhoto()});
   const check=elem('label',undefined,'checkline'),toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=prefs.dither;toggle.onchange=()=>{prefs.dither=toggle.checked;if(raw)renderPhoto()};check.append(toggle,'ディザリング');
   const actions=elem('div',undefined,'camera-actions');
   const live=btn('カメラ起動',startCamera),shutter=btn('● 撮影',shoot,'soft-button primary-camera'),native=btn('端末カメラ',()=>pickPhoto(captureInput)),importBtn=btn('写真を選択',()=>pickPhoto(importInput)),saveTape=btn('📼 テープ保存',storePhoto,'soft-button primary-camera'),device=btn('端末へ保存／共有',exportCurrent),gallery=btn('VIDEO TAPE',openGallery);
   shutter.disabled=saveTape.disabled=device.disabled=true;
   const status=elem('p','撮影した画像を端末内だけで変換します。','camera-info'),saved=elem('p','','saved-badge');
   actions.append(live,shutter,native,importBtn,saveTape,device);
   controls.append(fmt,size,check,actions,gallery,status,saved);
   grid.append(preview,controls);body.append(grid);
   ui={video,canvas,standby,led,shutter,live,saveTape,device,status,saved,preview};
   if(autoStart)startCamera();
 }
 async function startCamera(){
   if(view!=='camera'||!ui)return;
   releaseStream();const token=epoch,local=ui;
   renderVersion++;raw=null;ready=null;savedId=null;local.canvas.hidden=true;local.standby.hidden=false;local.saved.textContent='';local.shutter.disabled=local.saveTape.disabled=local.device.disabled=true;
   local.live.disabled=true;local.status.textContent='背面カメラの使用を許可してください。';
   try{
     if(!navigator.mediaDevices?.getUserMedia)throw Error('NOT_SUPPORTED');
     const acquired=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
     if(epoch!==token||ui!==local||view!=='camera'||!panel.open){acquired.getTracks().forEach(t=>t.stop());return}
     stream=acquired;local.video.srcObject=stream;local.video.hidden=false;local.standby.hidden=true;local.led.textContent='LIVE';
     await local.video.play();
     if(epoch!==token||ui!==local)return;
     local.shutter.disabled=false;local.live.disabled=false;local.live.textContent='カメラ再起動';local.status.textContent='撮影ボタンで確定。変換は撮影後に行います。';
     stream.getVideoTracks().forEach(t=>t.addEventListener('ended',()=>{if(epoch===token&&ui===local){releaseStream();local.shutter.disabled=true;local.standby.hidden=false;local.led.textContent='STANDBY';local.live.disabled=false;local.status.textContent='カメラが停止しました。再起動してください。'}}));
   }catch(e){
     if(epoch!==token||ui!==local)return;
     releaseStream();local.live.disabled=false;local.standby.hidden=false;local.led.textContent='STANDBY';local.status.textContent='カメラを直接起動できません。「端末カメラ」または「写真を選択」をお試しください。';
   }
 }
 // Copy a bounded, correctly oriented frame; imported data is decoded by the browser.
 function prepareSource(source,w,h){
   if(!w||!h)throw Error('画像を読み込めません');
   const ratio=Math.min(1,2048/Math.max(w,h)),c=document.createElement('canvas');
   c.width=Math.max(1,Math.round(w*ratio));c.height=Math.max(1,Math.round(h*ratio));
   const ctx=c.getContext('2d',{alpha:false});ctx.fillStyle='#110f17';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(source,0,0,c.width,c.height);return c;
 }
 function shoot(){
   if(!ui||view!=='camera'||!stream)return;
   try{const v=ui.video;raw=prepareSource(v,v.videoWidth,v.videoHeight);releaseStream();ui.live.disabled=false;ui.shutter.disabled=true;ui.standby.hidden=true;ui.led.textContent='CAPTURED';renderPhoto()}catch(e){notify('映像の準備がまだできていません')}
 }
 function pickPhoto(input){
   if(!ui)return;releaseStream();ui.shutter.disabled=true;ui.live.disabled=false;if(!raw){ui.standby.hidden=false;ui.led.textContent='STANDBY'}input.click();
 }
 async function importPhoto(input){
   const file=input.files?.[0];input.value='';if(!file||view!=='camera'||!ui)return;
   if(file.size>40*1024*1024){notify('写真は40MBまでです');return}
   releaseStream();const token=epoch,local=ui;local.status.textContent='写真を読み込み中…';local.live.disabled=false;
   const url=URL.createObjectURL(file);
   try{
     const im=new Image();await new Promise((res,rej)=>{im.onload=res;im.onerror=rej;im.src=url});
     if(epoch!==token||ui!==local||view!=='camera'||!panel.open)return;
     raw=prepareSource(im,im.naturalWidth,im.naturalHeight);local.shutter.disabled=true;local.standby.hidden=true;local.led.textContent='IMPORTED';renderPhoto();
   }catch{if(epoch===token&&ui===local){local.status.textContent='この画像を読み込めませんでした。JPEG・PNGなどをお試しください。';if(!raw){local.standby.hidden=false;local.shutter.disabled=true;local.led.textContent='STANDBY'}}}
   finally{URL.revokeObjectURL(url)}
 }
 captureInput.onchange=()=>importPhoto(captureInput);importInput.onchange=()=>importPhoto(importInput);
 function renderPhoto(){
   if(!ui||!raw||view!=='camera')return;
   const version=++renderVersion,local=ui,opts={...prefs};ready=null;savedId=null;local.saved.textContent='';local.saveTape.disabled=local.device.disabled=true;
   try{
     const d=P.sizes(raw.width,raw.height,opts.size), small=document.createElement('canvas');small.width=d.w;small.height=d.h;
     const sctx=small.getContext('2d',{willReadFrequently:true});sctx.imageSmoothingEnabled=true;sctx.imageSmoothingQuality='high';sctx.drawImage(raw,0,0,d.w,d.h);
     const id=sctx.getImageData(0,0,d.w,d.h);P.quantize(id.data,d.w,d.h,opts.mode,opts.dither);sctx.putImageData(id,0,0);
     const out=local.canvas;out.width=d.outW;out.height=d.outH;const ctx=out.getContext('2d',{alpha:false});ctx.imageSmoothingEnabled=false;ctx.drawImage(small,0,0,d.outW,d.outH);
     out.hidden=false;local.video.hidden=true;local.standby.hidden=true;local.led.textContent='PIXEL PREVIEW';
     local.status.textContent=d.w+' × '+d.h+' ドット / PNG '+d.outW+' × '+d.outH;
     out.toBlob(blob=>{if(!blob||version!==renderVersion||ui!==local)return;ready={blob,opts,width:d.outW,height:d.outH,pixelWidth:d.w,pixelHeight:d.h,name:'retrio-pixel-'+Date.now()+'.png'};local.saveTape.disabled=local.device.disabled=false},'image/png');
   }catch{local.status.textContent='変換に失敗しました。もう一度お試しください。'}
 }
 function tapeDB(){
   if(!tapeDBPromise)tapeDBPromise=new Promise((resolve,reject)=>{
     if(!window.indexedDB){reject(Error('IndexedDB unavailable'));return}
     try{const r=indexedDB.open('retrio-video-tape',1);
       r.onupgradeneeded=()=>{const store=r.result.createObjectStore('photos',{keyPath:'id'});store.createIndex('created','created')};
       r.onsuccess=()=>{const database=r.result;database.onversionchange=()=>database.close();resolve(database)};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('blocked'));
     }catch(e){reject(e)}
   });
   return tapeDBPromise.catch(e=>{tapeDBPromise=null;throw e});
 }
 async function tapeTx(mode,op){
   const d=await tapeDB();return new Promise((resolve,reject)=>{const t=d.transaction('photos',mode),r=op(t.objectStore('photos'));t.oncomplete=()=>resolve(r.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('aborted'))});
 }
 async function listPhotos(){
   const d=await tapeDB();return new Promise((resolve,reject)=>{const t=d.transaction('photos','readonly'),r=t.objectStore('photos').index('created').openCursor(null,'prev'),items=[];r.onsuccess=()=>{const c=r.result;if(c){items.push(c.value);c.continue()}else resolve(items)};r.onerror=()=>reject(r.error);t.onabort=()=>reject(t.error)});
 }
 async function addPhoto(photo){
   const d=await tapeDB();
   return new Promise((resolve,reject)=>{
     const t=d.transaction('photos','readwrite'),store=t.objectStore('photos');let count=0,bytes=0,limit=false;
     const q=store.openCursor();q.onsuccess=()=>{const c=q.result;if(c){count++;bytes+=c.value.blob?.size||0;c.continue();return}
       if(count>=MAX_PHOTOS||bytes+photo.blob.size>MAX_BYTES){limit=true;t.abort();return}store.add(photo);
     };
     t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(Error(limit?'TAPE_FULL':'SAVE_FAILED'));
   });
 }
 async function updateTapeCount(){try{const n=await tapeTx('readonly',s=>s.count());$('#tapeCount').textContent=String(n).padStart(2,'0')+' PHOTOS'}catch{$('#tapeCount').textContent='OFFLINE'}}
 async function storePhoto(){
   if(!ready||!ui||saveBusy||savedId)return;
   const local=ui,rendered=ready,id=safeId();saveBusy=true;local.saveTape.disabled=true;local.saved.textContent='保存中…';
   try{
     await addPhoto({id,created:Date.now(),...rendered});updateTapeCount();
     if(ui===local&&ready===rendered){savedId=id;local.saveTape.disabled=true;local.saved.textContent='✓ VIDEO TAPE に保存済み。端末保存もできます。'}
     notify('写真をVIDEO TAPEに保存しました');
   }catch(e){if(ui===local&&ready===rendered){local.saveTape.disabled=false;local.saved.textContent=e.message==='TAPE_FULL'?'テープ容量がいっぱいです。写真を整理してください。':'テープに保存できませんでした。端末への書き出しは可能です。'}}
   finally{if(ui===local)saveBusy=false}
 }
 async function blobBase64(blob){const u=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
 async function exportPhoto(photo){
   if(!photo?.blob)return;
   // iOS app (Capacitor): native share sheet / Photos library via window.RetrioNative.
   const native=window.RetrioNative;
   if(native&&typeof native.shareImage==='function'){
     try{
       const b64=await blobBase64(photo.blob);
       const shared=await native.shareImage(b64,photo.name);
       if(shared&&shared.shared){notify('共有シートを開きました。「画像を保存」で端末に保存できます。');return}
       const saved=await native.saveImage(b64,photo.name);
       if(saved&&saved.saved){notify('写真ライブラリに保存しました');return}
       if(saved&&saved.denied){notify('写真への追加が許可されていません。設定アプリで許可してください');return}
     }catch{}
   }
   const file=new File([photo.blob],photo.name,{type:'image/png'});
   // Native share sheet permits Save Image when the OS offers it. Otherwise download PNG.
   if(navigator.share&&navigator.canShare?.({files:[file]})){
     try{await navigator.share({files:[file],title:'RETRIO PIXEL PHOTO'});notify('共有画面を閉じました');return}
     catch(e){if(e.name==='AbortError')return;notify('共有できませんでした。PNGを書き出します')}
   }
   download(photo.blob,photo.name);notify('PNGを書き出しました。端末の保存先を確認してください。')
 }
 function exportCurrent(){if(ready)exportPhoto(ready)}
 function showPhoto(photo){
   cameraPanel('VIDEO TAPE / PLAYBACK','detail');
   const wrap=elem('div');wrap.dataset.rxCamera='detail';
   const img=document.createElement('img'),url=URL.createObjectURL(photo.blob);urls.push(url);img.src=url;img.alt='保存されたピクセル写真';img.className='tape-detail';
   wrap.append(img,elem('p',new Date(photo.created).toLocaleString('ja-JP')+' · '+(MODE_NAMES[photo.opts.mode]||'PIXEL')+' · '+photo.pixelWidth+'×'+photo.pixelHeight+' dots'));
   const row=elem('div',undefined,'row-buttons');row.append(btn('端末へ保存／共有',()=>exportPhoto(photo)),btn('テープに戻る',openGallery),btn('削除',()=>deletePhoto(photo)));wrap.append(row);body.append(wrap);
 }
 async function deletePhoto(photo){
   if(!confirm('VIDEO TAPEからこの写真を削除しますか？ 端末へ書き出した写真は削除されません。'))return;
   try{await tapeTx('readwrite',s=>s.delete(photo.id));notify('テープから削除しました');updateTapeCount();openGallery()}catch{notify('削除できませんでした')}
 }
 async function openGallery(){
   cameraPanel('RETRIO VIDEO TAPE','gallery');
   const wrap=elem('div');wrap.dataset.rxCamera='gallery';const top=elem('div',undefined,'gallery-top'),count=elem('span','読み込み中…');top.append(count,btn('＋ カメラ',()=>{showRear();openCamera(false)},'soft-button primary-camera'));const grid=elem('div',undefined,'tape-gallery');
   wrap.append(top,grid,elem('p','このテープは撮影写真のローカル保管庫です。ゲーム動画RECは従来通りゲーム画面から実行できます。'));body.append(wrap);
   try{
     const photos=await listPhotos();if(view!=='gallery'||!wrap.isConnected)return;
     const bytes=photos.reduce((sum,x)=>sum+x.blob.size,0);count.textContent=photos.length+' / '+MAX_PHOTOS+' 枚 · '+(bytes/1048576).toFixed(1)+' / 100 MB';
     if(!photos.length){grid.append(elem('p','まだ写真はありません。カメラから追加しましょう。'));return}
     photos.forEach(photo=>{
       const item=elem('article',undefined,'tape-item'),thumb=btn('',()=>showPhoto(photo),'tape-thumb'),img=document.createElement('img');
       const url=URL.createObjectURL(photo.blob);urls.push(url);img.src=url;img.loading='lazy';img.alt='ピクセル写真 '+new Date(photo.created).toLocaleDateString('ja-JP');thumb.append(img);
       item.append(thumb,elem('span',new Date(photo.created).toLocaleDateString('ja-JP')+' · '+(MODE_NAMES[photo.opts.mode]||'PIXEL'),'tape-meta'),btn('保存／共有',()=>exportPhoto(photo)),btn('削除',()=>deletePhoto(photo)));grid.append(item)
     })
   }catch(e){if(wrap.isConnected)count.textContent='テープを読み込めません。この環境では端末保存が制限されている可能性があります。'}
 }
 updateTapeCount();
})();
