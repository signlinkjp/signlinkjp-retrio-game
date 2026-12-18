const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../www/app.js'),'utf8');
// Execute the actual engine and configuration code without requiring a DOM or a browser binary.
const config=source.slice(source.indexOf('const palettes='),source.indexOf('let settings='));
const engine=source.slice(source.indexOf('const W=480'),source.indexOf('function hud('));
const noop=()=>{};
const endFlag={ended:false};
const c={Math,Number,JSON,Set,Array,Object,localStorage:{getItem:()=>null},keys:new Set(),flag:endFlag,endGame(){endFlag.ended=true},
 ctx:{fillRect:noop,fillText:noop,strokeRect:noop,beginPath:noop,moveTo:noop,lineTo:noop,closePath:noop,fill:noop}};
vm.createContext(c);
vm.runInContext(config+'\n'+engine+'\n'+`
globalThis.result={palettes:palettes.length,themes:themes.length,games:catalog.filter(g=>g.ready&&g.id!=='collection').length,titles:catalog.filter(g=>g.ready&&g.id!=='collection').map(g=>g.title)};
globalThis.cleaned=sanitize({palette:99,theme:'bad',favorites:['action','action','missing'],scores:{action:9999999,puzzle:-1}});
globalThis.crystal=crystalNew(); crystal.gems=[{x:crystal.p.x,y:crystal.p.y}]; crystalUpdate(crystal,0.01);
globalThis.shooter=shooterNew(); shooter.foes=[{x:200,y:100,speed:0}]; shooter.bullets=[{x:200,y:100}]; shooter.spawn=5; shootUpdate(shooter,0);
globalThis.puzzle=puzzleNew(); puzzle.board.fill(1); puzzleTap(puzzle);
`,c);
assert.deepEqual(JSON.parse(JSON.stringify(c.result)),{palettes:12,themes:3,games:5,titles:['CRYSTAL TRAIL','STAR CIRCUIT','PIXEL QUEST','PRISM LINK','NEON DRIFT']});
assert.equal(c.cleaned.palette,0);assert.equal(c.cleaned.theme,'color');assert.equal(c.cleaned.favorites.length,1);assert.equal(c.cleaned.scores.action,999999);assert.equal(c.cleaned.scores.puzzle,undefined);
assert.equal(c.crystal.level,2);assert.equal(c.crystal.score,100);assert.equal(c.crystal.gems.length,9);
assert.equal(c.shooter.score,100);assert.equal(c.shooter.foes.length,0);
assert.equal(c.puzzle.moves,23);assert.equal(c.puzzle.score,23040);assert(c.puzzle.board.every(v=>v>=0&&v<=4));

// ===== PIXEL QUEST (RPG) =====
vm.runInContext(`
globalThis.rpg=rpgNew();
globalThis.rpgInfo={enemies:rpg.enemies.length,chests:rpg.chests.length,items:rpg.items.length,gates:rpg.gates.length,
 bossHp:rpg.enemies.find(e=>e.type==='boss').hp,slimes:rpg.enemies.filter(e=>e.type==='slime').length,skeletons:rpg.enemies.filter(e=>e.type==='skeleton').length,
 rows:rpgMap.map(r=>r.length),heartChests:rpg.chests.filter(c=>c.kind==='heart').length};
globalThis.rpgMoveTest=(()=>{const x0=rpg.p.x;keys.add('right');rpgUpdate(rpg,0.1);keys.clear();return rpg.p.x-x0})();
const hp0=rpg.hp;keys.add('b');rpg.inv=0;rpgHurt(rpg,2,rpg.p.x+8,rpg.p.y);const hpGuard=rpg.hp;keys.clear();rpg.inv=0;
rpgHurt(rpg,2,rpg.p.x+8,rpg.p.y);const hpHurt=rpg.hp;rpg.inv=0;rpg.hp=6;
globalThis.rpgGuard={hpGuard,hpHurt};
const px=rpg.p.x,py=rpg.p.y;
const s1=rpgEnemy('slime',px+12,py);rpg.enemies.push(s1);rpg.facing.x=1;rpg.facing.y=0;
rpg.atkAnim=0;rpg.atkCd=0;rpgAttack(rpg);const slimeAfter1=s1.hp;
rpg.atkAnim=0;rpg.atkCd=0;rpgAttack(rpg);const slimeDead=s1.dead;
const s2=rpgEnemy('slime',px+12,py);rpg.enemies.push(s2);
rpg.atkAnim=0;rpg.atkCd=0;rpgAttack(rpg);rpg.atkAnim=0;rpg.atkCd=0;rpgAttack(rpg);
const s3=rpgEnemy('slime',px+12,py);rpg.enemies.push(s3);
rpg.atkAnim=0;rpg.atkCd=0;rpgAttack(rpg);rpg.atkAnim=0;rpg.atkCd=0;rpgAttack(rpg);
globalThis.rpgFight={slimeAfter1,slimeDead,level:rpg.level,atk:rpg.atk,maxHp:rpg.maxHp,exp:rpg.exp,next:rpg.next,score:rpg.score};
rpg.p.x=rpg.chests[0].x;rpg.p.y=rpg.chests[0].y;rpg.atkAnim=0;rpg.atkCd=0;const pot0=rpg.potions;rpgAttack(rpg);const chestOpened=rpg.chests[0].open;const pot1=rpg.potions;
const heartChest=rpg.chests.find(c=>c.kind==='heart');rpg.p.x=heartChest.x;rpg.p.y=heartChest.y;rpg.atkAnim=0;rpg.atkCd=0;const max0=rpg.maxHp;rpgAttack(rpg);const heartHp=rpg.maxHp-max0;
rpg.hp=2;rpgPotion(rpg);const hpPotion=rpg.hp;const potsPotion=rpg.potions;
globalThis.rpgChest={pot0,pot1,chestOpened,heartHp,hpPotion,potsPotion};
rpg.enemies=rpg.enemies.filter(e=>e.dead||e.type==='boss');
const px2=rpg.p.x,py2=rpg.p.y;const sk=rpgEnemy('skeleton',px2+20,py2);rpg.enemies.push(sk);rpg.shots.push({x:px2+30,y:py2,vx:0,vy:0,t:2});
const mag0=rpg.magic;rpgMagic(rpg);globalThis.rpgMagic={skDead:sk.dead,magicUsed:mag0-rpg.magic,shots:rpg.shots.length};
const item=rpg.items.find(i=>!i.taken);rpg.p.x=item.x;rpg.p.y=item.y;rpgUpdate(rpg,0.01);const keyGot=rpg.keys;
const gate=rpg.gates[0];rpg.p.x=gate.x*30+15;rpg.p.y=gate.y*30+30;rpgUpdate(rpg,0.01);globalThis.rpgKey={keyGot,gateOpen:gate.open,pairOpen:rpg.gates.filter(q=>q.y===gate.y&&q.open).length,keysAfter:rpg.keys};
const boss=rpg.enemies.find(e=>e.type==='boss');rpg.p.x=boss.x;rpg.p.y=boss.y+28;rpg.facing.x=0;rpg.facing.y=-1;boss.hp=1;
flag.ended=false;rpg.atkAnim=0;rpg.atkCd=0;rpgAttack(rpg);globalThis.rpgBoss={dead:boss.dead,won:rpg.won,ended:flag.ended};
`,c);
assert.equal(c.rpgInfo.enemies,7);assert.equal(c.rpgInfo.slimes,3);assert.equal(c.rpgInfo.skeletons,3);
assert.equal(c.rpgInfo.chests,3);assert.equal(c.rpgInfo.items,2);assert.equal(c.rpgInfo.gates,4);assert.equal(c.rpgInfo.bossHp,16);
assert(c.rpgInfo.rows.every(n=>n===16),'rpgMap rows must be 16 wide');
assert.equal(c.rpgInfo.heartChests,1);
assert(c.rpgMoveTest>2,'rpg player moves right');
assert.deepEqual(JSON.parse(JSON.stringify(c.rpgGuard)),{hpGuard:6,hpHurt:4});
assert.equal(c.rpgFight.slimeAfter1,1);assert.equal(c.rpgFight.slimeDead,true);
assert.equal(c.rpgFight.level,2);assert.equal(c.rpgFight.atk,2);assert.equal(c.rpgFight.maxHp,7);assert.equal(c.rpgFight.exp,0);assert.equal(c.rpgFight.next,6);
assert.equal(c.rpgFight.score,400,'3 slimes=300 + level-up bonus 100');
assert.equal(c.rpgChest.pot0,2);assert.equal(c.rpgChest.pot1,3);assert.equal(c.rpgChest.chestOpened,true);assert.equal(c.rpgChest.heartHp,1);
assert.equal(c.rpgChest.hpPotion,5);assert.equal(c.rpgChest.potsPotion,2);
assert.equal(c.rpgMagic.skDead,true);assert.equal(c.rpgMagic.magicUsed,1);assert.equal(c.rpgMagic.shots,0);
assert.equal(c.rpgKey.keyGot,1);assert.equal(c.rpgKey.gateOpen,true);assert.equal(c.rpgKey.pairOpen,2);assert.equal(c.rpgKey.keysAfter,0);
assert.equal(c.rpgBoss.dead,true);assert.equal(c.rpgBoss.won,true);assert.equal(c.rpgBoss.ended,true);

// ===== NEON DRIFT (RACING) =====
vm.runInContext(`
globalThis.race=neonNew();
globalThis.raceInfo={segs:race.segs.length,rivals:race.rivals.length,oils:race.oils.length,cones:race.cones.length,laps:race.totalLaps,time:race.timeLeft,curve0:race.segs[0].curve,curvePeak:Math.max(...race.segs.map(s=>Math.abs(s.curve)))};
// accelerate for 1s
keys.clear();keys.add('a');for(let i=0;i<120;i++)neonUpdate(race,1/60);const speed1=race.speed,pos1=race.position,gaugeHeld=race.turboGauge;
// steer right
const x0=race.playerX;keys.add('right');for(let i=0;i<20;i++)neonUpdate(race,1/60);const steerDelta=race.playerX-x0;keys.delete('right');
// brake slows
const spBeforeBrake=race.speed;keys.delete('a');keys.add('b');for(let i=0;i<30;i++)neonUpdate(race,1/60);const spAfterBrake=race.speed;keys.delete('b');
globalThis.raceBasics={speed1,pos1,gaugeHeld,steerDelta,brakeDrop:spBeforeBrake-spAfterBrake};
// turbo from rapid-tap style charge
const rt=neonNew();rt.turboGauge=99;rt.speed=6000;keys.clear();keys.add('a');neonUpdate(rt,0.1);globalThis.raceTurbo={timer:rt.turboTimer>0,gauge:rt.turboGauge};
// rival collision
const rc=neonNew();keys.clear();rc.speed=6000;rc.position=1000;rc.playerX=0;rc.hitCd=0;rc.rivals[0].z=1100;rc.rivals[0].lane=0;
neonUpdate(rc,1/60);globalThis.raceHit={speed:rc.speed,hitCd:rc.hitCd};
// oil slip
const ro=neonNew();ro.speed=6000;ro.position=1000;ro.playerX=0.4;ro.slip=0;ro.oilCd=0;ro.oils[0].z=1100;ro.oils[0].lane=0.4;
neonUpdate(ro,1/60);globalThis.raceOil={slip:ro.slip>0};
// cone crash
const rk=neonNew();rk.speed=6000;rk.position=1000;rk.playerX=0.2;rk.hitCd=0;rk.cones[0].z=1100;rk.cones[0].lane=0.2;
neonUpdate(rk,1/60);globalThis.raceCone={speed:rk.speed};
// lap crossing adds time and increments lap
const rl=neonNew();rl.speed=9000;rl.position=1000*200-5;rl.lap=1;rl.timeLeft=10;flag.ended=false;keys.clear();keys.add('a');
neonUpdate(rl,1/60);globalThis.raceLap={lap:rl.lap,timeLeft:rl.timeLeft,ended:flag.ended};
// finish after lap 3 -> won + endGame
const rf=neonNew();rf.speed=9000;rf.position=3*1000*200-5;rf.lap=3;rf.timeLeft=8;rf.score=12000;flag.ended=false;
neonUpdate(rf,1/60);globalThis.raceFinish={won:rf.won,ended:flag.ended,score:Math.floor(rf.score)};
// time out -> endGame without win
const rto=neonNew();rto.timeLeft=0.01;rto.speed=100;flag.ended=false;
neonUpdate(rto,1/60);globalThis.raceTimeout={won:rto.won,ended:flag.ended,timeLeft:rto.timeLeft};
// auto-driver: hold A, proportional steering to counteract curves/oil/rival bumps -> must finish 3 laps
const auto=neonNew();keys.clear();keys.add('a');flag.ended=false;let frames=0;
while(!flag.ended&&frames<60*150){
 keys.delete('left');keys.delete('right');
 const cur=auto.segs[Math.floor(auto.position/auto.segLen)%auto.N].curve;
 const want=cur*0.24-auto.playerX*0.75;
 if(want>0.06)keys.add('right');else if(want<-0.06)keys.add('left');
 neonUpdate(auto,1/60);frames++;
}
globalThis.raceAuto={won:auto.won,ended:flag.ended,frames,lap:auto.lap,score:Math.floor(auto.score),timeLeft:auto.timeLeft};
keys.clear();
`,c);
assert.equal(c.raceInfo.segs,1000);assert.equal(c.raceInfo.rivals,14);assert.equal(c.raceInfo.oils,10);assert.equal(c.raceInfo.cones,12);
assert.equal(c.raceInfo.laps,3);assert.equal(c.raceInfo.time,60);assert.equal(c.raceInfo.curve0,0);assert(c.raceInfo.curvePeak>2.4);
assert(c.raceBasics.speed1>2500,'race accelerates');assert(c.raceBasics.pos1>1000,'race advances');
assert(c.raceBasics.gaugeHeld>5,'holding A charges turbo gauge');
assert(c.raceBasics.steerDelta>0.2,'right steers right');
assert(c.raceBasics.brakeDrop>1000,'B brakes');
assert.equal(c.raceTurbo.timer,true);assert.equal(c.raceTurbo.gauge,0);
assert(c.raceHit.speed<3000,'rival collision cuts speed');assert(c.raceHit.hitCd>0);
assert.equal(c.raceOil.slip,true);
assert(c.raceCone.speed<2500,'cone crash cuts speed');
assert.equal(c.raceLap.lap,2);assert(c.raceLap.timeLeft>20);assert.equal(c.raceLap.ended,false);
assert.equal(c.raceFinish.won,true);assert.equal(c.raceFinish.ended,true);assert(c.raceFinish.score>12000);
assert.equal(c.raceTimeout.won,false);assert.equal(c.raceTimeout.ended,true);assert.equal(c.raceTimeout.timeLeft,0);
assert.equal(c.raceAuto.won,true,'auto-driver must clear 3 laps');
assert(c.raceAuto.frames<60*120,'auto-driver finishes with time to spare: '+(c.raceAuto.frames/60).toFixed(1)+'s');

console.log('PASS: palette/theme/catalog counts (5 games incl. PIXEL QUEST & NEON DRIFT), backup sanitization, gem collection/stage progression, shooter collision/score, puzzle group removal/refill/score, RPG (map/enemies/chests/keys/gates/guard/attack/level-up/potion/magic/boss clear), racing (accelerate/steer/brake/turbo/rival/oil/cone/lap/finish/timeout/auto-driver 3-lap clear '+(c.raceAuto.frames/60).toFixed(1)+'s)');
