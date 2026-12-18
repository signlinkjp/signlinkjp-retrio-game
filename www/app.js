'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const palettes=[
 ['RXクラシック','#efd2ad','#b91f31','#a92329','#fff3cd','#3c2928'],
 ['クリームレッド','#f9e8c8','#942c29','#b04134','#fff9e6','#482926'],
 ['LCDパープル','#c4bfd7','#63508f','#7e5bb4','#f3edff','#34284b'],
 ['メタルブラック','#555761','#292830','#bd9256','#a9a9af','#16171b'],
 ['ネイビーブルー','#748db5','#183b6a','#174d8c','#dbeaff','#1a2b49'],
 ['スカイブルー','#b7d8ea','#316c9b','#397eaa','#f3fcff','#234661'],
 ['ミントグリーン','#bbdbc8','#227d78','#2c9a8f','#e4fff0','#24504d'],
 ['サクラピンク','#f2c1ce','#b65079','#b95074','#ffedf3','#663046'],
 ['イエロー','#efd66a','#574821','#b6861f','#fff3b0','#3c3021'],
 ['ホワイトブルー','#e8e9e3','#3567a4','#437ca9','#ffffff','#3e4b61'],
 ['ウッドブラウン','#cf9d6f','#693b2d','#8b492a','#ffe0b8','#4c2b24'],
 ['オリーブ','#bec59b','#52613b','#798549','#ecf2d0','#3b422c']
];
const themes=[['color','カラー8bit'],['green','グリーンLCD'],['amber','アンバーCRT']];
const catalog=[
 {id:'action',name:'アクション',title:'CRYSTAL TRAIL',icon:'sword',ready:true},
 {id:'shooter',name:'シューティング',title:'STAR CIRCUIT',icon:'ship',ready:true},
 {id:'rpg',name:'RPG',title:'PIXEL QUEST',icon:'slime',ready:true},
 {id:'puzzle',name:'パズル',title:'PRISM LINK',icon:'blocks',ready:true},
 {id:'race',name:'レース',title:'NEON DRIFT',icon:'flag',ready:true},
 {id:'sports',name:'スポーツ',icon:'ball'},
 {id:'table',name:'テーブル',icon:'cards'},
 {id:'brain',name:'脳トレ',icon:'brain'},
 {id:'collection',name:'コレクション',icon:'star',ready:true}
];
const defaults={palette:0,theme:'color',crt:true,favorites:[],scores:{}};
function readSettings(){try{return sanitize(JSON.parse(localStorage.getItem('retrio-settings')||'{}'))}catch{return {...defaults}}}
function sanitize(v){v=v&&typeof v==='object'?v:{};return {palette:Number.isInteger(v.palette)&&palettes[v.palette]?v.palette:0,theme:themes.some(t=>t[0]===v.theme)?v.theme:'color',crt:typeof v.crt==='boolean'?v.crt:true,favorites:Array.isArray(v.favorites)?[...new Set(v.favorites.filter(id=>catalog.some(g=>g.ready&&g.id===id&&id!=='collection')))]:[],scores:Object.fromEntries(Object.entries(v.scores||{}).filter(([id,n])=>catalog.some(g=>g.ready&&g.id===id&&id!=='collection')&&Number.isFinite(n)&&n>=0).map(([id,n])=>[id,Math.min(999999,Math.floor(n))]))}}
let settings=readSettings(),selected=0, toastTimer, mode='home';
function save(){try{localStorage.setItem('retrio-settings',JSON.stringify(settings))}catch{notify('設定を端末に保存できませんでした')}}
function notify(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2500)}
function applyTheme(){const [_,...v]=palettes[settings.palette];['face','edge','accent','shine','buttonbg'].forEach((k,i)=>$('#stage').style.setProperty('--'+k,v[i]));$('#stage').dataset.theme=$('#playView').dataset.theme=settings.theme;$('#stage').classList.toggle('crt',settings.crt);$('#playView').classList.toggle('crt',settings.crt)}
function resize(){const vp=window.visualViewport;const w=vp?.width||innerWidth,h=vp?.height||innerHeight;$('#stage').style.setProperty('--scale',Math.min((w-14)/1120,(h-10)/598,1.65));}
window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);
const pattern={
 sword:['...........22','..........232','.........232.','........232..','.......232...','......232....','..1..232.....','...1232......','....13.......','...111.......','..44.1.......','.44..........','44...........'],
 ship:['......5......','.....565.....','.....565.....','....56665....','....56665....','...1566651...','...1566651...','..115666511..','.11156665111.','1111156511111','..1..777..1..','.....777.....','......8......'],
 slime:['.............','....99999....','...9aaaaa9...','..9aaaaaaa9..','.9aaaaaaaaa9.','9aa1aaa1aaaa9','9aa1aaa1aaaa9','9aaaaaaaaaaa9','.9aa222aaaa9.','..999999999..'],
 blocks:['.............','.666..777....','.666..777....','.666..777....','.....aaa.....','.bbb.aaa.555.','.bbb.aaa.555.','.bbb.....555.','.ccc.222.333.','.ccc.222.333.','.ccc.222.333.'],
 flag:['..111111111..','..121212121..','..112121211..','..121212121..','..112121211..','..121212121..','..1..........','..1..........','..1..........','..1..........','11111........'],
 ball:['....11111....','..112222211..','.12221112221.','1222111112221','1222111112221','1112211122111','1122222222211','1222211122221','1222111112221','.12221112221.','..112222211..','....11111....'],
 cards:['.....222222..','..2222333322.','.222225333322','2221222333322','2211122333322','2221222333322','2221222333322','2222222333322','.222222333322','..222222222..'],
 brain:['....dddd.....','..dddddedd...','.dddeeddddd..','.ddddeeddddd.','ddeddddddeddd','ddeddddeddddd','dddddddeddddd','.ddddddddd...','..ddddd......','...ddd.......'],
 star:['......7......','.....777.....','.....777.....','7777777777777','.77777777777.','..777777777..','...7777777...','..777777777..','..777..7777..','.777....7777.'],
 palette:['...ddddddd...','..ddddddddd..','.dd7dd6ddad.','.ddddddddddd.','ddddddddddddd','dd5dddddddddd','dddddddddddd.','..ddd1dddd...','...ddd1dd....'],
 record:['..2222222....','.211111112...','.212222212.11','.212222212112','.212222212112','.212222212.11','.211111112...','..2222222....'],
 photo:['...dddddd....','..dddddddd...','ddddddddddddd','d11111111111d','d11ddddddd11d','d1dd66666dd1d','d1dd6ddd6dd1d','d1dd66666dd1d','d11ddddddd11d','d11111111111d','ddddddddddddd'],
 data:['..77777......','.77777777777.','.78888888887.','7777777777777','7888888888887','7888888888887','7888888888887','7777777777777']
};
const colors={'1':'#211a31','2':'#f5f1df','3':'#76bafa','4':'#d4923a','5':'#fc575b','6':'#58a9fc','7':'#ffdb4b','8':'#e59740','9':'#208a69','a':'#60ea9b','b':'#df5c6a','c':'#a879ff','d':'#ba80e8','e':'#7950ba'};
function icon(canvas,name){const ctx=canvas.getContext('2d'), rows=pattern[name]||pattern.star;ctx.clearRect(0,0,24,24);const max=Math.max(...rows.map(r=>r.length)),scale=Math.min(2,Math.floor(24/Math.max(max,rows.length)));const x=Math.floor((24-max*scale)/2),y=Math.floor((24-rows.length*scale)/2);rows.forEach((row,iy)=>[...row].forEach((ch,ix)=>{if(colors[ch]){ctx.fillStyle=colors[ch];ctx.fillRect(x+ix*scale,y+iy*scale,scale,scale)}}))}
function drawMenu(){const grid=$('#gameGrid');grid.replaceChildren();catalog.forEach((g,i)=>{const b=document.createElement('button');b.className='game-tile'+(!g.ready?' future':'')+(i===selected?' selected':'');b.dataset.id=g.id;b.setAttribute('aria-label',g.name+(g.ready?'':' 開発予定'));b.setAttribute('aria-pressed',String(i===selected));const c=document.createElement('canvas');c.width=c.height=24;c.setAttribute('aria-hidden','true');const label=document.createElement('span');label.textContent=g.name;b.append(c,label);if(!g.ready){const sm=document.createElement('small');sm.textContent='準備中';b.append(sm)}if(settings.favorites.includes(g.id)){const fav=document.createElement('span');fav.className='fav-dot';fav.textContent='★';b.append(fav)}b.addEventListener('click',()=>{selected=i;drawMenu();openCatalog(g)});grid.append(b);icon(c,g.icon)});}
$$('canvas[data-icon]').forEach(c=>icon(c,c.dataset.icon));
function moveMenu(key){const dy=key==='up'?-3:key==='down'?3:key==='left'?-1:1;selected=(selected+dy+9)%9;drawMenu()}
function toggleFavorite(){const g=catalog[selected];if(!g.ready||g.id==='collection'){notify('遊べるゲームを選んでください');return}const i=settings.favorites.indexOf(g.id);if(i>=0){settings.favorites.splice(i,1);notify('お気に入りから削除しました')}else{settings.favorites.push(g.id);notify('お気に入りに追加しました ★')}save();drawMenu()}
function openCatalog(g){if(g.id==='collection'){showCollection();return}if(!g.ready){notify(g.name+'は今後の追加予定です');return}startGame(g.id)}
const panel=$('#panel'), body=$('#panelBody');
function openPanel(title){$('#panelTitle').textContent=title;body.replaceChildren();if(!panel.open)panel.showModal()}
function closePanel(){if(panel.open)panel.close()}
$('#closePanel').onclick=closePanel;panel.addEventListener('click',e=>{if(e.target===panel)closePanel()});
function elem(tag,text,cls){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el}
function btn(label,handler,cls='soft-button'){const b=elem('button',label,cls);b.addEventListener('click',handler);return b}
function palettePanel(){openPanel('COLOR PALETTE');body.append(elem('h3','本体カラー — 12種類'));const grid=elem('div',undefined,'palette-grid');palettes.forEach((p,i)=>{let b=btn('',()=>{settings.palette=i;save();applyTheme();palettePanel()},'palette-choice');b.setAttribute('aria-pressed',String(settings.palette===i));let sw=elem('div',undefined,'swatches');p.slice(1,4).forEach(color=>{let s=elem('i');s.style.background=color;sw.append(s)});b.append(sw,elem('span',p[0]));grid.append(b)});body.append(grid,elem('h3','画面テーマ — 3画面共通'));const row=elem('div',undefined,'theme-row');themes.forEach(([v,name])=>{let b=btn(name,()=>{settings.theme=v;save();applyTheme();palettePanel()},'theme-choice');b.setAttribute('aria-pressed',String(settings.theme===v));row.append(b)});body.append(row);const label=elem('label',undefined,'toggle-row'),check=document.createElement('input');check.type='checkbox';check.checked=settings.crt;check.onchange=()=>{settings.crt=check.checked;save();applyTheme()};label.append(check,'CRT走査線');body.append(label)}
function showCollection(){openPanel('COLLECTION ★');const ready=catalog.filter(g=>g.ready&&g.id!=='collection');ready.forEach(g=>{const r=elem('div',undefined,'row-buttons');r.style.marginBottom='6px';const play=btn((settings.favorites.includes(g.id)?'★ ':'')+g.title+'  BEST '+(settings.scores[g.id]||0),()=>{closePanel();startGame(g.id)});r.append(play,btn(settings.favorites.includes(g.id)?'★解除':'☆登録',()=>{selected=catalog.indexOf(g);toggleFavorite();showCollection()}));body.append(r)});}
function homeKey(key){if(panel.open){if(key==='b')closePanel();return}if(['up','down','left','right'].includes(key))moveMenu(key);else if(key==='a')openCatalog(catalog[selected]);else if(key==='b')goHome();else if(key==='x')palettePanel();else if(key==='y')toggleFavorite()}
$$('[data-key]').forEach(b=>{b.addEventListener('click',()=>homeKey(b.dataset.key));b.addEventListener('pointerdown',()=>b.classList.add('held'));['pointerup','pointerleave','pointercancel'].forEach(e=>b.addEventListener(e,()=>b.classList.remove('held')))});
$('#homeButton').onclick=()=>{closePanel();selected=0;drawMenu();notify('RETRIO HOME')};
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function dataPanel(){openPanel('DATA MEMORY');body.append(elem('p','本体カラー、画面テーマ、お気に入り、ハイスコアを端末内に保存します。音楽ファイルは別管理です。'));let r=elem('div',undefined,'row-buttons');r.append(btn('設定を書き出す',()=>download(new Blob([JSON.stringify({format:'RETRIO-1',settings},null,2)],{type:'application/json'}),'retrio-backup.json')),btn('設定を読み込む',()=>$('#backupFile').click()),btn('初期化',()=>{if(confirm('設定とハイスコアを初期化しますか？ 音楽は残ります。')){settings=sanitize({});save();applyTheme();drawMenu();dataPanel();notify('初期化しました')}}));body.append(r)}
$('#backupFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>1e6)throw Error();const b=JSON.parse(await f.text());if(b.format!=='RETRIO-1'||!b.settings)throw Error();settings=sanitize(b.settings);save();applyTheme();drawMenu();notify('設定を読み込みました');dataPanel()}catch{notify('設定ファイルが読み込めません')}};
$$('[data-tool]').forEach(b=>b.onclick=()=>{const t=b.dataset.tool;if(t==='palette')palettePanel();if(t==='data')dataPanel();if(t==='photo')toolPanel('写真撮影','ゲーム中に画面上の ▣ ボタンを押すと、ゲーム画面をPNGで保存します。');if(t==='record')toolPanel('動画REC','ゲーム中に REC を押すと、対応ブラウザでゲーム画面を録画できます。音声は含まれません。')});
function toolPanel(title,msg){openPanel(title);body.append(elem('p',msg),btn('ゲームを選ぶ',()=>{closePanel();selected=0;drawMenu()}))}
// Music Pack: only user-selected local audio. IndexedDB stores files, never uploads.
let dbPromise,tracks=[],current=-1,objectUrl=null;
function db(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{try{const q=indexedDB.open('retrio-music',1);q.onupgradeneeded=()=>q.result.createObjectStore('tracks',{keyPath:'id'});q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)}catch(e){reject(e)}});return dbPromise}
async function transact(mode,op){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('tracks',mode),r=op(t.objectStore('tracks'));t.oncomplete=()=>resolve(r.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}
async function loadMusic(){try{tracks=(await transact('readonly',s=>s.getAll())).sort((a,b)=>a.created-b.created);if(tracks.length)selectTrack(0,false);updateMusic()}catch{notify('この環境では音楽の端末保存に対応していません')}}
function updateMusic(){const track=tracks[current];$('#musicCount').textContent=String(tracks.length).padStart(2,'0');$('#trackTitle').textContent=track?.name||'音楽を追加する ＋';$('#stage').classList.toggle('playing',!$('#audio').paused)}
function selectTrack(i,play){if(!tracks.length){current=-1;updateMusic();return}current=(i+tracks.length)%tracks.length;const a=$('#audio');a.pause();if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(tracks[current].file);a.src=objectUrl;if(play)a.play().catch(()=>notify('この音楽形式は再生できません'));updateMusic()}
$('#audio').onplay=updateMusic;$('#audio').onpause=updateMusic;$('#audio').onended=()=>selectTrack(current+1,true);$('#audio').onerror=()=>{if($('#audio').getAttribute('src'))notify('音楽を再生できません')};
$('#addTrack').onclick=()=>$('#audioFiles').click();$('#playTrack').onclick=()=>{if(current<0){$('#audioFiles').click();return}$('#audio').play().catch(()=>notify('この音楽形式は再生できません'))};$('#pauseTrack').onclick=()=>$('#audio').pause();$('#prevTrack').onclick=()=>selectTrack(current-1,!$('#audio').paused);$('#nextTrack').onclick=()=>selectTrack(current+1,!$('#audio').paused);$('#cartridgeButton').onclick=musicPanel;
function musicPanel(){openPanel('RETRIO MUSIC PACK');body.append(elem('p','自分の端末にある音楽を追加・保存・再生できます。'));const list=elem('div',undefined,'track-list');tracks.forEach((t,i)=>{const r=elem('div',undefined,'track-item');r.append(btn((i===current?'▶ ':'')+t.name,()=>{selectTrack(i,true);musicPanel()}),btn('削除',async()=>{if(!confirm('この曲をパックから削除しますか？'))return;try{await transact('readwrite',s=>s.delete(t.id));$('#audio').pause();$('#audio').removeAttribute('src');$('#audio').load();if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null;tracks=tracks.filter(x=>x.id!==t.id);current=-1;if(tracks.length)selectTrack(0,false);updateMusic();musicPanel()}catch{notify('削除できませんでした')}}));list.append(r)});if(!tracks.length)list.append(elem('p','保存済みの音楽はありません。'));body.append(list,btn('＋ 音楽を追加',()=>$('#audioFiles').click()))}
$('#audioFiles').onchange=async e=>{const files=[...e.target.files];e.target.value='';let count=0;for(const f of files){if(f.size>40*1024*1024){notify('1曲40MBまでです');continue}if(f.type&&!f.type.startsWith('audio/')){notify('音楽ファイルを選択してください');continue}const t={id:globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random(),name:f.name,created:Date.now()+count,file:f};try{await transact('readwrite',s=>s.put(t));tracks.push(t);count++}catch{notify('音楽を保存できませんでした')}}if(count){if(current<0)selectTrack(0,false);updateMusic();notify(count+'曲を追加しました');if(panel.open)musicPanel()}};
for(let i=0;i<8;i++){let b=elem('i');b.style.setProperty('--h',(10+((i*17)%40))+'px');$('#vu').append(b)}
// Original pixel-art game engine: separate full-screen view, no home chassis.
const canvas=$('#gameCanvas'), ctx=canvas.getContext('2d',{alpha:false});ctx.imageSmoothingEnabled=false;
let game=null,gameId='',paused=false,over=false,keys=new Set(),raf=0,lastTime=0,recorder=null,recordChunks=[],lastFrame=null;
const W=480,H=270;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const rand=(a,b)=>Math.random()*(b-a)+a;const hit=(a,b,r)=>Math.abs(a.x-b.x)<r&&Math.abs(a.y-b.y)<r;
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function label(text,x,y,color='#fff2d5',size=10,align='left'){ctx.fillStyle=color;ctx.font='bold '+size+'px monospace';ctx.textAlign=align;ctx.textBaseline='top';ctx.fillText(text,Math.round(x),Math.round(y))}
function sprite(rows,x,y,scale=1,p=colors){rows.forEach((r,i)=>[...r].forEach((v,j)=>{if(p[v])rect(x+j*scale,y+i*scale,scale,scale,p[v])}))}
const hero=['.....111....','....16661...','...1666661..','...1662261..','...166221...','....1111....','..15555551..','.1552552551.','.1555555551.','..15555551..','...111111...','...11..11...','..111..111..'];
function backdrop(t=0){
 rect(0,0,W,H,'#181d3a');for(let y=0;y<120;y+=5){const f=y/120;rect(0,y,W,5,'rgb('+Math.floor(41+83*f)+','+Math.floor(33+42*f)+','+Math.floor(83+37*f)+')')}
 for(let i=0;i<36;i++){const x=(i*91+19)%480,y=(i*47)%86;rect(x,y,1+(i%4===0),1,'#f7bcaa')}
 // pixel sun and distant stepped peaks
 for(let py=-22;py<=22;py+=2){const span=Math.floor(Math.sqrt(484-py*py));rect(365-span,55+py,span*2,2,py%6===0?'#eb8e65':'#ffc278')}
 for(let layer=0;layer<3;layer++){const c=['#563d64','#3d4865','#29394d'][layer];for(let x=0;x<W;x+=4){const y=95+layer*15+Math.floor((Math.sin(x*.031+layer*2)+Math.cos(x*.063+layer))*11/4)*4;rect(x,y,4,H-y,c)}}
}
function crystalNew(){return {p:{x:240,y:148},gems:Array.from({length:9},(_,i)=>({x:75+(i*97)%340,y:82+(i*43)%128})),enemies:[{x:100,y:120,vx:38},{x:380,y:190,vx:-42},{x:260,y:92,vx:30}],hp:3,score:0,level:1,inv:0,t:0,dash:0}}
function crystalUpdate(g,dt){
 g.t+=dt;g.inv=Math.max(0,g.inv-dt);g.dash=Math.max(0,g.dash-dt);let dx=(keys.has('right')?1:0)-(keys.has('left')?1:0),dy=(keys.has('down')?1:0)-(keys.has('up')?1:0);const mag=Math.hypot(dx,dy)||1;let sp=g.dash>0?142:77;g.p.x=clamp(g.p.x+dx/mag*sp*dt,33,W-33);g.p.y=clamp(g.p.y+dy/mag*sp*dt,70,H-43);
 g.gems=g.gems.filter(a=>{if(hit(a,g.p,10)){g.score+=100;return false}return true});
 for(const e of g.enemies){e.x+=e.vx*dt;if(e.x<35||e.x>W-35){e.x=clamp(e.x,35,W-35);e.vx*=-1}if(hit(e,g.p,12)&&g.inv===0){g.hp--;g.inv=1.1;if(!g.hp)endGame()}}
 if(!g.gems.length){g.level++;g.gems=Array.from({length:9},()=>({x:rand(45,W-45),y:rand(76,H-48)}));g.enemies.push({x:rand(45,W-45),y:rand(90,H-50),vx:rand(36,60)*(Math.random()<.5?-1:1)});}
}
function crystalDraw(g){backdrop(g.t);rect(0,67,W,H-67,'#355646');
 for(let y=68;y<H;y+=16)for(let x=0;x<W;x+=16){const n=(x*13+y*7)%9;rect(x,y,15,15,((x+y)/16)%2===0?'#3b614b':'#385944');rect(x+n,y+3,2,2,'#52795a');if(n===2)rect(x+11,y+10,2,4,'#64875d')}
 // path, flowers and border details
 for(let y=70;y<H;y+=4){const x=232+Math.floor(Math.sin(y*.031)*20/4)*4;rect(x-17,y,35,4,'#aa8661');rect(x-13,y,27,4,'#c2a478');if(y%12===0)rect(x+4,y,8,1,'#856e54')}
 for(let i=0;i<20;i++){let x=(i*67)%480,y=67+((i*59)%190);if(x<31||x>449){rect(x,y+7,3,13,'#563c38');rect(x-7,y,17,10,'#234c4b');rect(x-5,y-4,13,13,'#347269');rect(x-2,y-8,7,9,'#65a472')}}
 for(const a of g.gems){const bounce=Math.round(Math.sin(g.t*4+a.x)*2);rect(a.x-5,a.y+6,11,2,'#243d43');sprite(['...22...','..2662..','.266662.','26666662','.266662.','..2662..','...22...'],a.x-4,a.y-7+bounce,1)}
 for(const e of g.enemies){rect(e.x-7,e.y+6,15,3,'#263d39');sprite(pattern.slime,e.x-6,e.y-6,1,{'9':'#78315b','a':'#e06c91','1':'#291d35','2':'#f8d8d2'})}
 rect(g.p.x-6,g.p.y+5,13,3,'#263d39');if(g.inv===0||Math.floor(g.inv*12)%2===0)sprite(hero,g.p.x-6,g.p.y-10,1);
 hud('CRYSTAL TRAIL',g.score,'STAGE '+g.level+'  HP '+('♥'.repeat(g.hp)));label('← ↑ ↓ →  MOVE    A  DASH',240,H-12,'#fff0cf',9,'center')
}
function shooterNew(){return {p:{x:240,y:209},bullets:[],foes:[],sparks:[],hp:3,score:0,t:0,spawn:0,cool:0,inv:0}}
function shootUpdate(g,dt){g.t+=dt;g.spawn-=dt;g.cool-=dt;g.inv=Math.max(0,g.inv-dt);g.p.x=clamp(g.p.x+(Number(keys.has('right'))-Number(keys.has('left')))*118*dt,20,W-20);g.p.y=clamp(g.p.y+(Number(keys.has('down'))-Number(keys.has('up')))*88*dt,65,H-24);if(keys.has('a')&&g.cool<=0){g.bullets.push({x:g.p.x,y:g.p.y-9});g.cool=.17}if(g.spawn<=0){g.foes.push({x:rand(24,W-24),y:55,speed:rand(24,50)+g.score/150});g.spawn=Math.max(.24,.78-g.score/6000)}for(const b of g.bullets)b.y-=170*dt;for(const e of g.foes){e.y+=e.speed*dt;e.x+=Math.sin(e.y*.07)*24*dt}for(const e of g.foes){if(e.dead)continue;for(const b of g.bullets){if(!b.dead&&hit(b,e,9)){e.dead=b.dead=true;g.score+=100;g.sparks.push({x:e.x,y:e.y,t:.25});break}}if(!e.dead&&(e.y>H-10||hit(e,g.p,12))){e.dead=true;if(!g.inv){g.hp--;g.inv=1;if(!g.hp)endGame()}}}g.bullets=g.bullets.filter(b=>!b.dead&&b.y>42);g.foes=g.foes.filter(e=>!e.dead);g.sparks=g.sparks.filter(s=>(s.t-=dt)>0)}
function shootDraw(g){rect(0,0,W,H,'#080d26');for(let i=0;i<110;i++){let x=(i*137)%W,y=(i*29+g.t*(8+i%17))%H;rect(x,y,i%7===0?2:1,i%7===0?2:1,['#32476d','#7886ba','#e2dcf3'][i%3])}for(let py=-47;py<=47;py+=3){let s=Math.floor(Math.sqrt(2209-py*py));rect(383-s,99+py,2*s,3,['#4c315d','#694d80','#795891'][Math.abs(Math.floor(py/8))%3])}
 for(const b of g.bullets)rect(b.x-1,b.y,3,9,'#f9dc83');for(const e of g.foes){sprite(pattern.ship.slice().reverse(),e.x-6,e.y-6,1,{'5':'#9f325c','6':'#ea6594','1':'#733170','7':'#d23c62','8':'#ffbc7c'})}for(const s of g.sparks){rect(s.x-8,s.y,17,2,'#ffe680');rect(s.x,s.y-8,2,17,'#ffe680');rect(s.x-4,s.y-4,8,8,'#fff5cd')}if(!g.inv||Math.floor(g.inv*12)%2===0)sprite(pattern.ship,g.p.x-6,g.p.y-6,1);hud('STAR CIRCUIT',g.score,'SHIELD '+('♥'.repeat(g.hp)));label('← ↑ ↓ → MOVE    A HOLD FIRE',240,H-12,'#dce6fc',9,'center')}
const prismColors=['#dd5c73','#49a7d9','#56c38a','#e7ba48','#a278dc'];
function puzzleNew(){let board=[];for(let i=0;i<48;i++)board.push(Math.floor(Math.random()*5));return {board,x:3,y:2,score:0,moves:24,t:0,mark:null,flash:0}}
function group(g,x,y){const p=y*8+x,v=g.board[p],seen=new Set([p]),q=[p];while(q.length){let n=q.shift(),ix=n%8,iy=Math.floor(n/8);for(const [nx,ny] of [[ix-1,iy],[ix+1,iy],[ix,iy-1],[ix,iy+1]]){const k=ny*8+nx;if(nx>=0&&nx<8&&ny>=0&&ny<6&&!seen.has(k)&&g.board[k]===v){seen.add(k);q.push(k)}}}return [...seen]}
function puzzleTap(g){const set=group(g,g.x,g.y);if(set.length<2){g.flash=.35;return}g.moves--;g.score+=set.length*set.length*10;for(const n of set)g.board[n]=-1;for(let x=0;x<8;x++){const c=[];for(let y=5;y>=0;y--){const v=g.board[y*8+x];if(v>=0)c.push(v)}for(let y=5;y>=0;y--)g.board[y*8+x]=c[5-y]??Math.floor(Math.random()*5)}if(g.moves<=0)endGame()}
function puzzleDraw(g){rect(0,0,W,H,'#17162c');for(let i=0;i<24;i++){const x=(i*97)%W,y=(i*47)%H;rect(x,y,2,2,'#524867')}const ox=151,oy=47, sz=22;rect(ox-4,oy-4,sz*8+8,sz*6+8,'#51496a');rect(ox-2,oy-2,sz*8+4,sz*6+4,'#100e22');for(let y=0;y<6;y++)for(let x=0;x<8;x++){let n=g.board[y*8+x],c=prismColors[n];let xx=ox+x*sz,yy=oy+y*sz;rect(xx+1,yy+1,20,20,c);rect(xx+3,yy+3,16,3,'#ffffff66');rect(xx+3,yy+6,3,11,'#ffffff44');rect(xx+3,yy+17,16,3,'#00000044');let cx=xx+10,cy=yy+10;switch(n){case 0:rect(cx-4,cy-1,9,3,'#782b46');rect(cx-1,cy-4,3,9,'#782b46');break;case 1:rect(cx-4,cy-4,9,9,'#24618b');break;case 2:for(let i=0;i<5;i++)rect(cx-i,cy-4+i*2,2*i+1,2,'#276b58');break;case 3:rect(cx-3,cy-5,7,11,'#9b7430');break;default:rect(cx-5,cy-2,11,5,'#57388a');}}
 const xx=ox+g.x*sz,yy=oy+g.y*sz;ctx.strokeStyle=g.flash>0?'#ff5e70':'#fff9bc';ctx.lineWidth=2;ctx.strokeRect(xx,yy,sz,sz);hud('PRISM LINK',g.score,'MOVES '+g.moves);label('同じ色が隣接するグループを消そう',240,192,'#eee2c9',11,'center');label('← ↑ ↓ → SELECT   A CLEAR',240,H-12,'#eee2c9',9,'center')}
// ---- PIXEL QUEST (top-down mini RPG) ----
const rpgMap=[
'################',
'#..............#',
'#......B.......#',
'#..............#',
'#..............#',
'#..............#',
'#....C.........#',
'#..............#',
'#####GG#########',
'#..............#',
'#....k....k....#',
'#..............#',
'#..............#',
'#..K...k.......#',
'#..............#',
'#...C..........#',
'#..............#',
'#####GG#########',
'#..............#',
'#..s.......s...#',
'#..............#',
'#......K.......#',
'#..............#',
'#....s....C....#',
'#..............#',
'#......P.......#',
'################'];
const skelRows=['..222222..','.22222222.','.2.1111.2.','.2.1111.2.','.22222222.','..211112..','.22222222.','.2.2..2.2.','.22.222.22','..2.222.2.','..2....2..','.222..222.'];
const keyRows=['..777..','.7...7.','.7...7.','..777..','...7...','...7...','...77..','...7...'];
function rpgEnemy(type,x,y){
 if(type==='slime')return {type,x,y,r:8,hp:2,maxHp:2,spd:24,dmg:1,exp:1,score:100,dead:false,hurt:0,shoot:0};
 if(type==='skeleton')return {type,x,y,r:8,hp:3,maxHp:3,spd:36,dmg:1,exp:2,score:200,dead:false,hurt:0,shoot:2+((Math.round(x+y)*7)%10)/10};
 return {type:'boss',x,y,r:15,hp:16,maxHp:16,spd:17,dmg:2,exp:0,score:2000,dead:false,hurt:0,shoot:0,spawn:4};
}
function rpgNew(){
 const T=30,rows=rpgMap;
 const g={T,mapW:16,mapH:rows.length,worldW:16*T,worldH:rows.length*T,tiles:[],gates:[],chests:[],items:[],enemies:[],shots:[],texts:[],
  level:1,exp:0,next:3,hp:6,maxHp:6,atk:1,potions:2,magic:2,keys:0,score:0,t:0,inv:0,atkCd:0,atkAnim:0,healCd:0,magicFx:0,facing:{x:0,y:1},p:{x:0,y:0},won:false};
 for(let y=0;y<rows.length;y++){
  g.tiles.push([]);const line=rows[y];
  for(let x=0;x<16;x++){
   const ch=line[x]||'.';
   g.tiles[y].push(ch==='#'?1:ch==='G'?2:0);
   const cx=x*T+T/2,cy=y*T+T/2;
   if(ch==='G')g.gates.push({x,y,open:false});
   if(ch==='C')g.chests.push({x:cx,y:cy,open:false,kind:'potion'});
   if(ch==='K')g.items.push({x:cx,y:cy-2,kind:'key',taken:false});
   if(ch==='P'){g.p.x=cx;g.p.y=cy;}
   if(ch==='s'||ch==='k'||ch==='B')g.enemies.push(rpgEnemy(ch==='s'?'slime':ch==='k'?'skeleton':'boss',cx,cy));
  }
 }
 g.chests.sort((a,b)=>b.y-a.y);if(g.chests.length)g.chests[g.chests.length-1].kind='heart';
 return g;
}
function rpgSolid(g,x,y){
 const T=g.T,half=7;
 for(const q of [[x-half,y-half],[x+half,y-half],[x-half,y+half],[x+half,y+half]]){
  const tx=Math.floor(q[0]/T),ty=Math.floor(q[1]/T);
  if(tx<0||ty<0||tx>=g.mapW||ty>=g.mapH)return true;
  const t=g.tiles[ty][tx];
  if(t===1)return true;
  if(t===2){const gt=g.gates.find(v=>v.x===tx&&v.y===ty);if(!gt||!gt.open)return true;}
 }
 return false;
}
function rpgText(g,x,y,text,c){g.texts.push({x,y,text,c,t:.9});}
function rpgHurt(g,dmg,sx,sy){
 if(g.inv>0||g.won||g.hp<=0)return;
 if(keys.has('b')){g.inv=.28;rpgText(g,g.p.x,g.p.y-16,'GUARD','#7fd3ff');return;}
 g.hp-=dmg;g.inv=1.05;rpgText(g,g.p.x,g.p.y-16,'-'+dmg,'#ff7a8a');
 const dx=g.p.x-sx,dy=g.p.y-sy,d=Math.hypot(dx,dy)||1,nx=g.p.x+dx/d*10,ny=g.p.y+dy/d*10;
 if(!rpgSolid(g,nx,g.p.y))g.p.x=nx;if(!rpgSolid(g,g.p.x,ny))g.p.y=ny;
 if(g.hp<=0){g.hp=0;endGame();}
}
function rpgKill(g,e){
 if(e.dead)return;e.dead=true;g.exp+=e.exp;g.score+=e.score;rpgText(g,e.x,e.y-12,'+'+e.score,'#ffe680');
 if(e.type==='boss'){g.score+=2000;g.won=true;rpgText(g,e.x,e.y-28,'BOSS DOWN!','#ffd166');endGame();return;}
 while(g.exp>=g.next){g.exp-=g.next;g.level++;g.next=g.level*3;g.maxHp++;g.hp=Math.min(g.maxHp,g.hp+2);g.atk++;g.magic++;g.score+=100;g.inv=Math.max(g.inv,.6);rpgText(g,g.p.x,g.p.y-24,'LEVEL UP! Lv'+g.level,'#8ff0b0');}
}
function rpgAttack(g){
 if(g.atkAnim>0||g.atkCd>0||g.won)return;
 for(const c of g.chests){if(!c.open&&Math.hypot(c.x-g.p.x,c.y-g.p.y)<30){c.open=true;g.score+=100;if(c.kind==='heart'){g.maxHp++;g.hp=g.maxHp;rpgText(g,c.x,c.y-14,'MAX HP +1!','#ff9fb0');}else{g.potions++;rpgText(g,c.x,c.y-14,'POTION +1','#8ff0b0');}return;}}
 g.atkAnim=.2;g.atkCd=.34;
 const hx=g.p.x+g.facing.x*15,hy=g.p.y+g.facing.y*15;
 for(const e of g.enemies){if(e.dead)continue;if(Math.hypot(e.x-hx,e.y-hy)<18+e.r){e.hp-=g.atk;e.hurt=.16;const dx=e.x-g.p.x,dy=e.y-g.p.y,d=Math.hypot(dx,dy)||1,kx=e.x+dx/d*10,ky=e.y+dy/d*10;if(!rpgSolid(g,kx,e.y))e.x=kx;if(!rpgSolid(g,e.x,ky))e.y=ky;rpgText(g,e.x,e.y-e.r-8,String(g.atk),'#ffffff');if(e.hp<=0)rpgKill(g,e);}}
}
function rpgMagic(g){
 if(g.magic<=0||g.won)return;g.magic--;g.magicFx=.4;g.shots.length=0;
 const camY=clamp(g.p.y-H/2,0,g.worldH-H);
 for(const e of g.enemies){if(e.dead)continue;if(e.y>camY-30&&e.y<camY+H+30){e.hp-=3;e.hurt=.25;rpgText(g,e.x,e.y-e.r-8,'3','#9be8ff');if(e.hp<=0)rpgKill(g,e);}}
}
function rpgPotion(g){if(g.potions<=0||g.hp<=0||g.hp>=g.maxHp)return;g.potions--;g.hp=Math.min(g.maxHp,g.hp+3);rpgText(g,g.p.x,g.p.y-18,'+3 HP','#8ff0b0');}
function rpgUpdate(g,dt){
 g.t+=dt;
 g.inv=Math.max(0,g.inv-dt);g.atkCd=Math.max(0,g.atkCd-dt);g.atkAnim=Math.max(0,g.atkAnim-dt);g.healCd=Math.max(0,g.healCd-dt);g.magicFx=Math.max(0,g.magicFx-dt);
 const p=g.p,T=g.T,guarding=keys.has('b');
 let dx=(keys.has('right')?1:0)-(keys.has('left')?1:0),dy=(keys.has('down')?1:0)-(keys.has('up')?1:0);
 if(dx||dy){const m=Math.hypot(dx,dy);dx/=m;dy/=m;if(!guarding){g.facing.x=dx;g.facing.y=dy;}const sp=guarding?42:84;
  const nx=p.x+dx*sp*dt;if(!rpgSolid(g,nx,p.y))p.x=nx;
  const ny=p.y+dy*sp*dt;if(!rpgSolid(g,p.x,ny))p.y=ny;
 }
 p.x=clamp(p.x,T/2,g.worldW-T/2);p.y=clamp(p.y,T/2,g.worldH-T/2);
 for(const gt of g.gates){if(gt.open)continue;if(g.keys>0){const gx=gt.x*T+T/2,gy=gt.y*T+T/2;if(Math.abs(p.x-gx)<32&&Math.abs(p.y-gy)<36){for(const q of g.gates)if(!q.open&&q.y===gt.y&&Math.abs(q.x-gt.x)<=1)q.open=true;g.keys--;g.score+=50;rpgText(g,gx,gy-10,'OPEN!','#ffe680');}}}
 for(const it of g.items){if(it.taken)continue;if(Math.hypot(it.x-p.x,it.y-p.y)<18){it.taken=true;g.keys++;g.score+=25;rpgText(g,it.x,it.y-12,'KEY +1','#ffe680');}}
 for(const e of g.enemies){
  if(e.dead)continue;e.hurt=Math.max(0,e.hurt-dt);
  const ddx=p.x-e.x,ddy=p.y-e.y,d=Math.hypot(ddx,ddy)||1;
  const active=e.type==='boss'?p.y<9*T+20:d<200;
  if(active&&d>e.r+8){const sp=e.spd*dt,mx=ddx/d*sp,my=ddy/d*sp,ex=e.x+mx,ey=e.y+my;if(!rpgSolid(g,ex,e.y))e.x=ex;if(!rpgSolid(g,e.x,ey))e.y=ey;}
  if(d<e.r+9&&g.inv<=0)rpgHurt(g,e.dmg,e.x,e.y);
  if(e.type==='skeleton'&&active&&d<190&&d>44){e.shoot-=dt;if(e.shoot<=0){e.shoot=2.4;const a=Math.atan2(ddy,ddx);g.shots.push({x:e.x,y:e.y,vx:Math.cos(a)*76,vy:Math.sin(a)*76,t:2.2});}}
  if(e.type==='boss'&&active){e.spawn-=dt;if(e.spawn<=0){e.spawn=5.5;const adds=g.enemies.filter(q=>!q.dead&&q.add).length;if(adds<2){const s=rpgEnemy('slime',e.x+(adds?26:-26),e.y+18);s.add=true;s.spd=30;g.enemies.push(s);rpgText(g,e.x,e.y-26,'スライム召喚!','#ff9fb0');}}}
 }
 for(const s of g.shots){s.x+=s.vx*dt;s.y+=s.vy*dt;s.t-=dt;if(rpgSolid(g,s.x,s.y)){s.t=0;continue;}if(Math.hypot(s.x-p.x,s.y-p.y)<10){if(g.inv<=0)rpgHurt(g,1,s.x,s.y);s.t=0;}}
 g.shots=g.shots.filter(s=>s.t>0);
 for(const t of g.texts){t.t-=dt;t.y-=20*dt;}
 g.texts=g.texts.filter(t=>t.t>0);
}
function rpgDraw(g){
 const p=g.p,T=g.T,camY=clamp(p.y-H/2,0,g.worldH-H);
 rect(0,0,W,H,'#0a0c15');
 const yTop=Math.max(0,Math.floor(camY/T)),yBot=Math.min(g.mapH-1,Math.floor((camY+H)/T)+1);
 for(let ty=yTop;ty<=yBot;ty++)for(let tx=0;tx<16;tx++){
  const sx=tx*T,sy=Math.round(ty*T-camY),tile=g.tiles[ty][tx];
  if(tile===1){
   rect(sx,sy,T,T,'#39334f');rect(sx,sy,T,4,'#6f6396');rect(sx+2,sy+6,12,9,'#474067');rect(sx+16,sy+6,12,9,'#474067');rect(sx+2,sy+18,12,9,'#423b60');rect(sx+16,sy+18,12,9,'#423b60');rect(sx,sy+T-2,T,2,'#201c30');
  }else if(tile===2){
   const gt=g.gates.find(v=>v.x===tx&&v.y===ty);
   if(gt&&gt.open){rect(sx,sy,T,T,'#171426');rect(sx,sy,T,1,'#28324a');}
   else{rect(sx,sy,T,T,'#4b2f22');rect(sx+3,sy,T-6,T,'#a8613a');rect(sx+8,sy,4,T,'#3a251c');rect(sx+18,sy,4,T,'#3a251c');rect(sx+3,sy+12,T-6,4,'#3a251c');rect(sx+11,sy+16,8,8,'#ffd75a');rect(sx+13,sy+18,4,4,'#4b2f22');}
  }else{
   const alt=((tx+ty)&1)===0;rect(sx,sy,T,T,alt?'#1a2133':'#1d2538');rect(sx,sy,T,1,'#273149');
   if((tx*7+ty*13)%5===0){rect(sx+6,sy+8,2,2,'#3c4a66');rect(sx+19,sy+17,2,2,'#3c4a66');}
   if((tx*3+ty*5)%11===0)rect(sx+22,sy+5,3,3,'#2c3852');
  }
 }
 for(const it of g.items){if(it.taken)continue;const sy=Math.round(it.y-camY);if(sy<-20||sy>H+20)continue;const bob=Math.round(Math.sin(g.t*5+it.x)*2);rect(it.x-11,sy+bob-10,22,20,'rgba(255,215,90,0.16)');sprite(keyRows,it.x-7,sy+bob-8,2,{'7':'#ffd75a'});}
 for(const c of g.chests){const sy=Math.round(c.y-camY);if(sy<-30||sy>H+30)continue;
  if(c.open){rect(c.x-12,sy-2,24,12,'#4a3520');rect(c.x-12,sy-2,24,3,'#7a5a32');}
  else{rect(c.x-13,sy-9,26,19,'#7a4a22');rect(c.x-13,sy-9,26,9,'#b0703a');rect(c.x-13,sy-1,26,2,'#3a2412');rect(c.x-4,sy-4,8,10,'#ffd75a');rect(c.x-1,sy-1,2,5,'#3a2412');rect(c.x-13,sy-9,26,2,'#e0a45a');}
 }
 const list=g.enemies.filter(e=>!e.dead).slice().sort((a,b)=>a.y-b.y);
 for(const e of list){
  const sy=Math.round(e.y-camY);if(sy<-40||sy>H+40)continue;
  if(e.type==='slime'){const b=Math.round(Math.sin(g.t*6+e.x)*1);const pal=e.hurt>0?{'9':'#ffffff','a':'#ffffff','1':'#9aa','2':'#ffffff'}:{'9':'#1f7a5a','a':'#63e69a','1':'#0b2b22','2':'#e9ffd9'};sprite(pattern.slime,e.x-13,sy-16+b,2,pal);}
  else if(e.type==='skeleton'){const b=Math.round(Math.sin(g.t*8+e.x)*1);const pal=e.hurt>0?{'2':'#ffffff','1':'#ccd'}:{'2':'#e9e7dc','1':'#151020'};sprite(skelRows,e.x-10,sy-20+b,2,pal);}
  else{const pal=e.hurt>0?{'9':'#ffffff','a':'#ffe6ff','1':'#ccd','2':'#fff'}:{'9':'#4a1a6e','a':'#c05ce0','1':'#1a0a2a','2':'#ffd9f5'};sprite(pattern.slime,e.x-19,sy-24,3,pal);rect(e.x-10,sy-32,20,6,'#ffd75a');rect(e.x-10,sy-36,4,5,'#ffd75a');rect(e.x-2,sy-38,4,7,'#ffd75a');rect(e.x+6,sy-36,4,5,'#ffd75a');rect(e.x-4,sy-30,2,2,'#ff5c7a');rect(e.x+2,sy-30,2,2,'#ff5c7a');}
 }
 for(const s of g.shots){const sy=Math.round(s.y-camY);rect(s.x-3,sy-3,6,6,'#f7f2c8');rect(s.x-1,sy-1,2,2,'#ffffff');}
 // player
 const py=Math.round(p.y-camY);const guarding=keys.has('b');
 rect(p.x-10,py+8,20,4,'rgba(0,0,0,0.35)');
 if(guarding){const gx=Math.round(p.x+g.facing.x*12),gy=Math.round(py+g.facing.y*12);rect(gx-6,gy-9,12,18,'#7fd3ff');rect(gx-3,gy-6,6,12,'#d6f4ff');}
 if(g.inv<=0||Math.floor(g.inv*14)%2===0)sprite(hero,p.x-13,py-18,2);
 if(g.atkAnim>0){const hx=Math.round(p.x+g.facing.x*17),hy=Math.round(py+g.facing.y*17);rect(hx-9,hy-9,18,18,'rgba(255,246,168,0.4)');rect(hx-6,hy-6,12,12,'#ffe680');rect(hx-3,hy-3,6,6,'#ffffff');}
 if(g.magicFx>0)rect(0,0,W,H,'rgba(190,240,255,'+(g.magicFx*.55).toFixed(2)+')');
 for(const t of g.texts){const sy=Math.round(t.y-camY);label(t.text,Math.round(t.x),sy,t.c,9,'center');}
 const boss=g.enemies.find(e=>e.type==='boss');
 if(boss&&!boss.dead&&(boss.hp<boss.maxHp||p.y<300)){rect(120,58,240,10,'#180f20');rect(122,60,Math.round(236*Math.max(0,boss.hp)/boss.maxHp),6,'#ff4f7a');label('BOSS '+Math.max(0,boss.hp)+'/'+boss.maxHp,240,70,'#ffb3c1',9,'center');}
 hud('PIXEL QUEST',g.score,'Lv'+g.level+' ♥'+g.hp+'/'+g.maxHp+' K'+g.keys+' X'+g.potions+' Y'+g.magic);
 label('←↑↓→ MOVE  A SWORD/OK  B GUARD/HEAL  X ITEM  Y MAGIC',240,H-12,'#fff0cf',9,'center');
 if(g.healCd>0)label('HEAL '+Math.ceil(g.healCd)+'s',14,H-26,'#7fd3ff',9);
}

// ---- NEON DRIFT (retro arcade racing) ----
const NEON={N:1000,segLen:200,roadW:2000,camH:1000,depth:0.84,draw:110,laps:3,time:60};
const neonCarRows=['..bbbbbbbbb..','.bbbbbbbbbbb.','bbwwwwwwwwwbb','bbwwwwwwwwwbb','bbbbbbbbbbbbb','.blllllllllb.','b.ll.....ll.b','..rr.....rr..'];
const neonBody=['#3fe0ff','#ff4fa3','#ffd166','#8f7dff'];
function neonCurve(i){
 const P=[[90,50,1.8],[180,60,-2.2],[290,45,2.6],[380,70,-1.8],[520,50,2.2],[620,40,-2.6],[720,60,1.6],[840,50,-2.0],[930,40,2.4]];
 let c=0;for(const q of P){if(i>=q[0]&&i<q[0]+q[1]){const t=(i-q[0])/q[1];c+=q[2]*Math.sin(Math.PI*t);}}
 return Math.round(c*100)/100;
}
let neonSegCache=null;
function neonSegments(){if(neonSegCache)return neonSegCache;neonSegCache=[];for(let i=0;i<NEON.N;i++)neonSegCache.push({curve:neonCurve(i)});return neonSegCache;}
function neonNew(){
 const g={segs:neonSegments(),N:NEON.N,segLen:NEON.segLen,roadW:NEON.roadW,camH:NEON.camH,depth:NEON.depth,draw:NEON.draw,totalLaps:NEON.laps,
  position:0,lap:1,speed:0,playerX:0,t:0,timeLeft:NEON.time,turboGauge:0,turboTimer:0,tapFx:0,drift:0,slip:0,slipDir:1,oilCd:0,hitCd:0,shake:0,offroad:false,lapFlash:0,
  score:0,won:false,rivals:[],oils:[],cones:[],parts:[]};
 for(let i=0;i<14;i++)g.rivals.push({z:(i*71*200+5200)%(NEON.N*NEON.segLen),lane:[-0.62,-0.3,0,0.32,0.64][i%5],speed:2600+((i*37)%7)*520,color:i%4});
 for(const q of [[110,0.4],[165,-0.5],[235,0.1],[305,-0.25],[410,0.5],[520,-0.55],[600,0.2],[700,-0.4],[790,0.45],[900,-0.15]])g.oils.push({z:q[0]*200,lane:q[1]});
 for(const q of [[130,-0.2],[200,0.55],[260,-0.6],[330,0.3],[360,-0.1],[470,0.6],[550,-0.55],[640,0.35],[720,-0.6],[820,0.15],[870,-0.45],[950,0.5]])g.cones.push({z:q[0]*200,lane:q[1]});
 return g;
}
function neonParts(g,c){for(let i=0;i<8;i++)g.parts.push({x:W/2+(i%4-1.5)*24,y:H-56,vx:(i%4-1.5)*40,vy:-30-(i%3)*24,t:.45,c});}
function neonUpdate(g,dt){
 g.t+=dt;g.tapFx=Math.max(0,g.tapFx-dt);g.lapFlash=Math.max(0,g.lapFlash-dt);g.hitCd=Math.max(0,g.hitCd-dt);g.oilCd=Math.max(0,g.oilCd-dt);g.shake=Math.max(0,g.shake-dt);
 if(g.turboTimer>0)g.turboTimer=Math.max(0,g.turboTimer-dt);
 const accel=keys.has('a'),brake=keys.has('b'),steer=(keys.has('right')?1:0)-(keys.has('left')?1:0);
 const baseMax=9000,sp=Math.min(1,g.speed/baseMax);
 if(accel&&g.turboTimer<=0&&g.speed>baseMax*0.45)g.turboGauge=Math.min(100,g.turboGauge+dt*11);
 if(g.turboGauge>=100&&g.turboTimer<=0){g.turboGauge=0;g.turboTimer=3.2;g.score+=200;g.shake=Math.max(g.shake,.2);neonParts(g,'#9be8ff');}
 const maxSpeed=(g.turboTimer>0?12500:baseMax)*(g.offroad?0.42:1);
 if(accel)g.speed+=(g.turboTimer>0?5200:3000)*dt;else g.speed-=900*dt;
 if(brake)g.speed-=(g.drift?2600:5200)*dt;
 if(g.speed>maxSpeed)g.speed=Math.max(maxSpeed,g.speed-4200*dt);
 if(g.speed<0)g.speed=0;if(g.speed>12500)g.speed=12500;
 g.drift=brake&&Math.abs(steer)>0&&g.speed>baseMax*0.3?1:0;
 const cur=g.segs[Math.floor(g.position/g.segLen)%g.N].curve;
 const gain=(1.55+1.35*Math.min(1,g.speed/baseMax))*(g.drift?1.6:1)*(g.slip>0?0.3:1);
 if(g.speed>80)g.playerX+=steer*gain*dt;
 g.playerX-=cur*Math.min(1,g.speed/baseMax)*0.62*dt*(g.turboTimer>0?0.8:1);
 if(g.slip>0){g.slip-=dt;g.playerX+=Math.sin(g.t*19)*0.85*dt*g.slipDir;}
 g.offroad=Math.abs(g.playerX)>1;
 if(g.offroad){g.speed=Math.max(0,g.speed-2600*dt);g.shake=Math.max(g.shake,.12);}
 g.playerX=clamp(g.playerX,-2.1,2.1);
 g.position+=g.speed*dt;g.score+=g.speed*dt*0.02;
 const L=g.N*g.segLen,lapEnd=g.lap*L;
 if(g.position>=lapEnd){
  if(g.lap>=g.totalLaps){g.score+=3000+Math.floor(Math.max(0,g.timeLeft)*40);g.won=true;endGame();return;}
  g.lap++;g.timeLeft+=25;g.score+=1500;g.lapFlash=1.4;
 }
 g.timeLeft-=dt;if(g.timeLeft<=0){g.timeLeft=0;endGame();return;}
 for(const r of g.rivals)r.z=(r.z+r.speed*dt)%L;
 const wrapDz=z=>{let d=z-g.position;if(d<-L/2)d+=L;if(d>L/2)d-=L;return d;};
 if(g.hitCd<=0){for(const r of g.rivals){const dz=wrapDz(r.z);if(Math.abs(dz)<230&&Math.abs(r.lane-g.playerX)<0.3){g.hitCd=.9;g.speed*=.45;g.shake=.5;g.score=Math.max(0,g.score-80);r.lane=clamp(r.lane+(r.lane>=g.playerX?.35:-.35),-.8,.8);neonParts(g,'#ffd166');break;}}}
 if(g.oilCd<=0&&g.slip<=0){for(const o of g.oils){const dz=wrapDz(o.z);if(Math.abs(dz)<150&&Math.abs(o.lane-g.playerX)<0.24){g.slip=.85;g.oilCd=1.1;g.slipDir=o.lane>=g.playerX?1:-1;g.speed*=.88;break;}}}
 if(g.hitCd<=0){for(const c of g.cones){const dz=wrapDz(c.z);if(Math.abs(dz)<130&&Math.abs(c.lane-g.playerX)<0.22){g.hitCd=.8;g.speed*=.32;g.shake=.55;neonParts(g,'#ff7a59');break;}}}
 for(const q of g.parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.t-=dt;}
 g.parts=g.parts.filter(q=>q.t>0);
}
function neonQuad(x1,y1,w1,x2,y2,w2,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x1-w1,y1);ctx.lineTo(x1+w1,y1);ctx.lineTo(x2+w2,y2);ctx.lineTo(x2-w2,y2);ctx.closePath();ctx.fill();}
function neonDraw(g){
 // sky & synthwave sun
 const sky=['#120a2a','#1c1040','#2a1558','#42196a','#6a2174','#9a2c6e','#d63f6b','#ff6b6b','#ffb36b'];
 for(let i=0;i<sky.length;i++)rect(0,Math.round(i*15),W,16,sky[i]);
 for(let py=-28;py<=28;py+=2){const span=Math.floor(Math.sqrt(784-py*py));const col=(py%8===0)?'#ff8fc7':'#ffd166';rect(240-span,86+py,span*2,2,col);}
 for(let layer=0;layer<2;layer++){const c=layer===0?'#2a1a52':'#1a1038';for(let x=0;x<W;x+=4){const y=118+layer*8+Math.floor((Math.sin(x*0.03+layer*2)+Math.cos(x*0.071))*6);rect(x,y,4,H-y,c);}}
 const baseIndex=Math.floor(g.position/g.segLen)%g.N,basePercent=(g.position%g.segLen)/g.segLen;
 let x=0,dx=-(g.segs[baseIndex].curve*basePercent);
 const pts=[];
 for(let n=0;n<g.draw;n++){
  const idx=(baseIndex+n)%g.N,seg=g.segs[idx],looped=idx<baseIndex;
  const z1=(looped?g.N*g.segLen:0)+idx*g.segLen-g.position,z2=z1+g.segLen;
  const s1=g.depth/Math.max(1,z1),s2=g.depth/Math.max(1,z2);
  const cx1=W/2+s1*(x-g.playerX*g.roadW)*W/2,cx2=W/2+s2*(x+dx-g.playerX*g.roadW)*W/2;
  const y1=H/2+s1*g.camH*H/2,y2=H/2+s2*g.camH*H/2;
  pts.push({idx,cx1,y1,w1:s1*g.roadW*W/2,cx2,y2,w2:s2*g.roadW*W/2,z1});
  x+=dx;dx+=seg.curve;
 }
 for(let n=g.draw-1;n>=0;n--){
  const p=pts[n];if(p.y1<=p.y2)continue;
  const alt=Math.floor(p.idx/3)%2===0;
  const ground=alt?'#1c0f38':'#160b2e',rub=alt?'#ff3fa4':'#3fe0ff',road=alt?'#2a2046':'#241b3e',lane=alt?'#f2deff':'#a79cd6';
  rect(0,Math.max(0,Math.floor(p.y2)),W,Math.ceil(p.y1-p.y2)+1,ground);
  neonQuad(p.cx1,p.y1,p.w1*1.2,p.cx2,p.y2,p.w2*1.2,rub);
  neonQuad(p.cx1,p.y1,p.w1,p.cx2,p.y2,p.w2,road);
  if(p.idx%4<2)for(const l of [-0.34,0.34])neonQuad(p.cx1+l*p.w1,p.y1,p.w1*0.028,p.cx2+l*p.w2,p.y2,p.w2*0.028,lane);
 }
 // roadside neon pylons (far -> near)
 for(let n=g.draw-1;n>=0;n--){
  const p=pts[n];if(p.idx%18!==9)continue;const f=p.w1/g.roadW;const h=760*f;if(h<3)continue;
  for(const side of [-1,1]){const px=p.cx1+side*p.w1*2.05;const col=(p.idx%36===9)?'#3fe0ff':'#ff4fa3';rect(px-3*f,Math.round(p.y1-h),Math.max(1,6*f),Math.ceil(h),'#2a1f55');rect(px-14*f,Math.round(p.y1-h-120*f),Math.max(2,28*f),Math.max(2,120*f),col);rect(px-9*f,Math.round(p.y1-h-95*f),Math.max(1,18*f),Math.max(1,70*f),'#fff0ff');}
 }
 // entities far -> near
 const L=g.N*g.segLen;
 const rel=z=>{let d=z-g.position;d%=L;if(d<0)d+=L;return d;};
 const ents=[];
 for(const r of g.rivals){const d=rel(r.z);if(d>250&&d<g.draw*g.segLen)ents.push({d,kind:'car',e:r});}
 for(const o of g.oils){const d=rel(o.z);if(d>250&&d<g.draw*g.segLen)ents.push({d,kind:'oil',e:o});}
 for(const c of g.cones){const d=rel(c.z);if(d>250&&d<g.draw*g.segLen)ents.push({d,kind:'cone',e:c});}
 ents.sort((a,b)=>b.d-a.d);
 for(const q of ents){
  const n=Math.min(g.draw-1,Math.floor(q.d/g.segLen));const p=pts[n];if(!p)continue;
  const frac=clamp((q.d-p.z1)/g.segLen,0,1);
  const cx=p.cx1+(p.cx2-p.cx1)*frac,cy=p.y1+(p.y2-p.y1)*frac,w=p.w1+(p.w2-p.w1)*frac;
  if(cy>H+40)continue;
  if(q.kind==='car'){const rw=w*0.30;if(rw<2)continue;sprite(neonCarRows,Math.round(cx+q.e.lane*w-rw/2),Math.round(cy-rw*0.62),rw/13,{b:neonBody[q.e.color],w:'#131a36',l:'#0c0d1a',r:'#ff4966'});}
  else if(q.kind==='oil'){const ow=w*0.42,oh=Math.max(2,w*0.075);rect(Math.round(cx+q.e.lane*w-ow/2),Math.round(cy-oh),Math.round(ow),Math.round(oh),'#07040f');rect(Math.round(cx+q.e.lane*w-ow/4),Math.round(cy-oh),Math.round(ow/3),Math.max(1,Math.round(oh/3)),'#3a2c78');}
  else{const cw=Math.max(2,w*0.075),ch=Math.max(3,w*0.16);const bx=Math.round(cx+q.e.lane*w-cw/2);rect(bx,Math.round(cy-ch),Math.round(cw),Math.round(ch),'#ff9f43');rect(bx,Math.round(cy-ch*0.55),Math.round(cw),Math.max(1,Math.round(ch*0.3)),'#fff3d6');}
 }
 // player car
 const steer=(keys.has('right')?1:0)-(keys.has('left')?1:0);
 const px=W/2+steer*8+(g.drift?Math.round(Math.sin(g.t*34)*2):0),py=H-20;
 if(g.turboTimer>0){const fl=Math.round(6+Math.abs(Math.sin(g.t*47))*6);rect(px-20,py-fl,8,fl,'#3fe0ff');rect(px+12,py-fl,8,fl,'#3fe0ff');rect(px-19,py-4,5,4,'#ffffff');rect(px+14,py-4,5,4,'#ffffff');}
 sprite(neonCarRows,Math.round(px-39),Math.round(py-48),6,{b:'#ffd23f',w:'#1a2448',l:'#12121f',r:'#ff4966'});
 for(const q of g.parts.slice(0,24))rect(Math.round(q.x),Math.round(q.y),3,3,q.c);
 if(g.shake>0)rect(0,0,W,H,'rgba(255,255,255,'+(g.shake*.18).toFixed(2)+')');
 if(g.turboTimer>0){for(let i=0;i<10;i++){const sx=(i*97+Math.floor(g.t*900))%W,sy=(i*53+Math.floor(g.t*1200))%H;rect(sx,sy,2,16,'rgba(160,232,255,0.55)');}label('TURBO!',240,96,'#9be8ff',18,'center');}
 if(g.lapFlash>0)label('LAP '+g.lap+' / '+g.totalLaps,240,96,'#ffd166',17,'center');
 if(g.slip>0)label('SLIP!',240,116,'#ff9fb0',12,'center');
 // gauges (top-right, under the HUD; bottom center is the player's car)
 rect(326,58,96,10,'#0c0e22');rect(328,60,Math.round(92*Math.min(1,g.speed/12500)),6,g.turboTimer>0?'#3fe0ff':'#ffd166');
 label(Math.round(g.speed/60)+' km/h',472,58,'#dfe7ff',9,'right');
 label('TURBO',322,73,'#9be8ff',8,'right');
 rect(326,72,108,8,'#0c0e22');const tg=Math.round(104*(g.turboTimer>0?1:g.turboGauge/100));rect(328,74,tg,4,g.turboTimer>0?'#9be8ff':(g.turboGauge>=99?'#ffffff':'#ff7ad9'));
 hud('NEON DRIFT',Math.floor(g.score),'LAP '+g.lap+'/'+g.totalLaps+'  '+Math.max(0,g.timeLeft).toFixed(1)+'s');
 label('←→ STEER  A ACCEL  B BRAKE/DRIFT',240,H-12,'#ffe6f5',9,'center');
}

function hud(title,score,status){rect(0,28,W,25,'#0a0c19e6');label(title,14,35,'#f5d391',11);label('SCORE '+String(score).padStart(6,'0'),245,35,'#fff5dd',11,'center');label(status,W-14,35,'#e8d5e0',11,'right')}
function startGame(id){closePanel();gameId=id;game=id==='action'?crystalNew():id==='shooter'?shooterNew():id==='rpg'?rpgNew():id==='race'?neonNew():puzzleNew();keys.clear();paused=over=false;mode='play';$('#homeView').hidden=true;$('#playView').hidden=false;$('#gamePause').textContent='Ⅱ';lastTime=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)}
function frame(now){if(mode!=='play'||!game)return;const dt=Math.min(.037,Math.max(0,(now-lastTime)/1000));lastTime=now;if(!paused&&!over){if(gameId==='action')crystalUpdate(game,dt);else if(gameId==='shooter')shootUpdate(game,dt);else if(gameId==='rpg')rpgUpdate(game,dt);else if(gameId==='race')neonUpdate(game,dt);else{game.t+=dt;game.flash=Math.max(0,game.flash-dt)}}if(gameId==='action')crystalDraw(game);else if(gameId==='shooter')shootDraw(game);else if(gameId==='rpg')rpgDraw(game);else if(gameId==='race')neonDraw(game);else puzzleDraw(game);if(paused||over){rect(123,97,234,68,'#111421ed');ctx.strokeStyle='#d5be83';ctx.strokeRect(123,97,234,68);label(over?(game.won?'GAME CLEAR':'GAME OVER'):'PAUSE',240,108,'#ffda75',19,'center');label(over?'A : RETRY    HOME : MENU':'Ⅱ : RESUME    HOME : MENU',240,139,'#e5dbc9',10,'center')}raf=requestAnimationFrame(frame)}
function endGame(){if(over)return;over=true;commitScore()}
function commitScore(){if(game){let v=game.score||0;if(v>(settings.scores[gameId]||0)){settings.scores[gameId]=v;save()}}}
function goHome(){if(mode==='play'){commitScore();if(recorder?.state==='recording')stopRecording();lastFrame=null;cancelAnimationFrame(raf);keys.clear();game=null;mode='home';$('#playView').hidden=true;$('#homeView').hidden=false;drawMenu()}closePanel()}
function pressPlay(key){if(!game)return;if(key==='b'&&gameId!=='rpg'&&gameId!=='race'){togglePause();return}if(over){if(key==='a')startGame(gameId);return}if(paused)return;keys.add(key);if(gameId==='action'&&key==='a'&&!game.dash)game.dash=.25;if(gameId==='puzzle'){if(key==='up')game.y=clamp(game.y-1,0,5);if(key==='down')game.y=clamp(game.y+1,0,5);if(key==='left')game.x=clamp(game.x-1,0,7);if(key==='right')game.x=clamp(game.x+1,0,7);if(key==='a')puzzleTap(game)}if(gameId==='rpg'){if(key==='a')rpgAttack(game);if(key==='b'&&game.healCd<=0&&game.hp<game.maxHp&&!game.won){game.healCd=8;game.hp=Math.min(game.maxHp,game.hp+2);rpgText(game,game.p.x,game.p.y-18,'HEAL +2','#8ff0b0');}if(key==='x')rpgPotion(game);if(key==='y')rpgMagic(game)}if(gameId==='race'&&key==='a'&&game.turboTimer<=0){game.turboGauge=Math.min(100,game.turboGauge+5);game.tapFx=.12}}
function togglePause(){if(!game||over)return;paused=!paused;keys.clear();$('#gamePause').textContent=paused?'▶':'Ⅱ'}
$('#gameHome').onclick=goHome;$('#gamePause').onclick=togglePause;
$$('[data-play]').forEach(b=>{const k=b.dataset.play;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);pressPlay(k)});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>keys.delete(k)))});
canvas.addEventListener('pointerdown',e=>{if(gameId!=='puzzle'||paused||over||!game)return;const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/W,r.height/H),x=(e.clientX-r.left-(r.width-W*scale)/2)/scale,y=(e.clientY-r.top-(r.height-H*scale)/2)/scale;let gx=Math.floor((x-151)/22),gy=Math.floor((y-47)/22);if(gx>=0&&gx<8&&gy>=0&&gy<6){game.x=gx;game.y=gy;puzzleTap(game)}});
const keyMap={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'a',' ':'a',a:'a',b:'b',x:'x',y:'y',w:'up',s:'down',d:'right'};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(mode==='play')goHome();return}if(mode==='play'&&(e.key==='p'||e.key==='P')){togglePause();e.preventDefault();return}if(panel.open)return;let k=keyMap[e.key]||keyMap[e.key.toLowerCase()];if(!k)return;e.preventDefault();if(mode==='play'){if(!e.repeat||(['puzzle','rpg','race'].includes(gameId)&&['up','down','left','right'].includes(k)))pressPlay(k)}else if(!e.repeat||['up','down','left','right'].includes(k))homeKey(k)});
document.addEventListener('keyup',e=>{let k=keyMap[e.key]||keyMap[e.key.toLowerCase()];keys.delete(k)});window.addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>{keys.clear();if(document.hidden&&mode==='play'&&!paused&&!over)togglePause()});
$('#gamePhoto').onclick=()=>{canvas.toBlob(b=>{if(b){download(b,'retrio-'+gameId+'-'+Date.now()+'.png');notify('ゲーム画面を書き出しました')}else notify('撮影できませんでした')},'image/png')};
function stopRecording(){if(recorder?.state==='recording')recorder.stop()}
$('#gameRecord').onclick=()=>{if(recorder?.state==='recording'){stopRecording();return}if(!canvas.captureStream||!window.MediaRecorder){notify('この環境ではゲーム録画に対応していません');return}let stream;try{stream=canvas.captureStream(30);recordChunks=[];const id=gameId,mime=['video/webm;codecs=vp9','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));let r=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);recorder=r;r.ondataavailable=e=>{if(e.data.size)recordChunks.push(e.data)};r.onstop=()=>{stream.getTracks().forEach(t=>t.stop());const type=r.mimeType||'video/webm',ext=type.includes('mp4')?'mp4':'webm';if(recordChunks.length)download(new Blob(recordChunks,{type}),'retrio-'+id+'-'+Date.now()+'.'+ext);$('#gameRecord').classList.remove('recording');$('#gameRecord').textContent='REC';recorder=null;notify('録画を終了しました')};r.onerror=()=>{notify('録画できませんでした');stream.getTracks().forEach(t=>t.stop());recorder=null;$('#gameRecord').textContent='REC';$('#gameRecord').classList.remove('recording')};r.start(1000);$('#gameRecord').classList.add('recording');$('#gameRecord').textContent='■ STOP';notify('ゲーム画面を録画中（最大60秒）');setTimeout(()=>{if(recorder===r)stopRecording()},60000)}catch{stream?.getTracks().forEach(t=>t.stop());notify('録画を開始できません')}};
applyTheme();resize();drawMenu();loadMusic();
