import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {BOSS_SPEED,bossAnimation} from '../public/boss-animation.js';
globalThis.Image=class{};globalThis.devicePixelRatio=1;
const {BuildingScene}=await import('../public/building-scene.js');

test('decorative boss writes, reads, roams, takes a cigar break, and returns to his desk',()=>{
  const seen=[];for(let time=0;time<110000;time+=100){const pose=bossAnimation(time);if(seen.at(-1)!==pose.activity)seen.push(pose.activity);if(pose.cigar)assert.equal(pose.mode,'standing');}
  assert.deepEqual(seen,['Writing reports','Reading reports','Making the rounds','Cigar break','Making the rounds','At the reference shelf','Making the rounds','Surveying the office','Making the rounds']);
  assert.deepEqual(bossAnimation(110000),bossAnimation(0));
  assert.deepEqual(bossAnimation(40000,true),bossAnimation(0),'reduced motion keeps the boss at the desk');
});

test('boss walking routes stay inside his office and go around the desk and report cabinet',()=>{
  for(let time=0;time<110000;time+=100){const pose=bossAnimation(time);if(pose.mode!=='walking')continue;
    assert.ok(pose.x>=50&&pose.x<=2150&&pose.y>=180&&pose.y<=880);
    assert.ok(!(pose.x>=510&&pose.x<=1270&&pose.y>=585&&pose.y<=690),'route avoids the front and legs of the desk');
    assert.ok(pose.x<1400,'route avoids the report cabinet');
    const next=bossAnimation(time+1);if(next.mode==='walking')assert.ok(Math.hypot(next.x-pose.x,next.y-pose.y)<1,'movement is continuous');
  }
});

test('boss leaves and returns to the same hidden seat anchor without position jumps',()=>{
  let leave=0;while(bossAnimation(leave).mode==='seated')leave++;
  const seated=bossAnimation(leave-1),departing=bossAnimation(leave),returning=bossAnimation(109999);
  assert.ok(Math.hypot(departing.x-seated.x,departing.y-seated.y)<1);
  assert.ok(Math.hypot(returning.x-seated.x,returning.y-seated.y)<1);
});

test('boss walks at one steady pace with strides measured in his own scale',()=>{
 for(let time=0;time<110000;time+=50){const pose=bossAnimation(time),next=bossAnimation(time+10);if(pose.mode!=='walking'||next.mode!=='walking'||next.distance<pose.distance)continue;
  assert.ok(Math.abs(next.distance-pose.distance-BOSS_SPEED/100)<.01);}
 const scene=new BuildingScene(createCanvas(900,550));scene.projects=[];scene.setAgents([]);const drawn=[];scene.bossPainter.drawWorker=worker=>drawn.push(worker);
 let time=0;while(bossAnimation(time).mode!=='walking')time+=100;time+=500;scene.drawBossRoom(time);
 assert.ok(drawn[0].walkDistance<bossAnimation(time).distance/2,'the enlarged boss takes proportionally longer strides');
});

test('boss animations never create session workers, claims, or report counts',()=>{
 const scene=new BuildingScene(createCanvas(900,550));scene.projects=[{path:'A',name:'Office'}];scene.setAgents([]);
 const report={totals:{projects:1,workers:0,subagents:0},counts:{working:0,waiting:0,delegating:0,unknown:0}};scene.report=report;
 for(const time of [5000,22000,30000,40000,62000,73000,84000,100000])scene.drawBossRoom(time);
 assert.deepEqual(scene.report,report);assert.equal(scene.bossPainter.workers.size,0);assert.equal(scene.bossPainter.reservations.size,0);
 assert.ok([...scene.floors.values()].every(floor=>floor.workers.size===0));
});
