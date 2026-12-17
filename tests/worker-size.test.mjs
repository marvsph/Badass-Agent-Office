import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {fileURLToPath} from 'node:url';
import {STANDING_FRAMES,UPRIGHT_HEIGHT,WALK_CYCLE} from '../public/worker-activity-frames.js';

globalThis.Image=class{};
const {OfficeScene}=await import('../public/office-scene.js');
const canvas=createCanvas(240,240),scene=new OfficeScene(canvas);
for(const [property,ready,file]of [['sprite','spriteReady','v1'],['walkSprite','walkReady','walk-cycle-v1'],['directionSeated','directionSeatedReady','seated-directions-v2'],['activitySprite','activityReady','thinking-writing-v1'],['leisureSprite','leisureReady','leisure-v1']]){
 const image=await loadImage(fileURLToPath(new URL(`../public/assets/office-workers-${file}.png`,import.meta.url)));Object.defineProperty(image,'naturalWidth',{get:()=>image.width});Object.defineProperty(image,'naturalHeight',{get:()=>image.height});scene[property]=image;scene[ready]=true;
}
scene.reduced=true;
// Draw the body alone and measure the pixels that actually reach the canvas.
const measure=(colorIndex,action,facing,walkDistance=0)=>{
 scene.ctx.clearRect(0,0,240,240);const draw=scene.ctx.drawImage,hidden=['circle','round','line','rect','polygon'];let count=0;
 scene.ctx.drawImage=(...args)=>{count++;draw.apply(scene.ctx,args);};for(const name of hidden)scene[name]=()=>{};
 scene.drawWorker({id:'size',seed:0,x:120,y:200,room:'game',action,direction:facing,walkDistance,seated:false,agent:{id:'size',name:'Size',colorIndex,status:'idle',kind:'done'},destination:{facing}},null,null);
 scene.ctx.drawImage=draw;for(const name of hidden)delete scene[name];assert.equal(count,1);
 const {data}=scene.ctx.getImageData(0,0,240,240);let top=240,bottom=0;const head=[];for(let y=0;y<240;y++){let n=0;for(let x=0;x<240;x++)if(data[(y*240+x)*4+3]>100){n++;if(y<150)head.push(x);}if(n>3){top=Math.min(top,y);bottom=y;}}
 return {height:bottom-top+1,bottom,head:(Math.min(...head)+Math.max(...head))/2,data:Buffer.from(data)};
};

test('every upright activity keeps the worker at one height with feet on the floor',()=>{
 for(let row=0;row<8;row++)for(const [action,facing]of [['walking','right'],['walking','left'],['walking','front'],['walking','back'],['standing','front'],['standing','right'],['standing','left'],['water','front'],['pingpong','right'],['arcade','back'],['shelf-reading','front']])for(const distance of [0,24,48,72]){
  const pose=measure(row,action,facing,distance);
  assert.ok(Math.abs(pose.height-UPRIGHT_HEIGHT)<=6,`${action} ${facing} draws worker ${row} at ${pose.height}`);
  assert.ok(Math.abs(pose.bottom-199)<=3,`${action} ${facing} keeps worker ${row} on the floor line`);
 }
});

test('side walking alternates four distinct steps without shaking the head',()=>{
 for(let row=0;row<8;row++)for(const facing of ['right','left']){
  const steps=[0,1,2,3].map(step=>measure(row,'walking',facing,step*WALK_CYCLE.sideStride));
  for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)assert.ok(!steps[a].data.equals(steps[b].data),'every step is its own frame');
  const outline=step=>step.data.filter((_,i)=>i%4===3);
  assert.ok(outline(steps[0]).equals(outline(steps[2]))&&outline(steps[1]).equals(outline(steps[3])),'opposite steps are whole drawings, never joined at the waist');
  const heads=steps.map(step=>step.head);assert.ok(Math.max(...heads)-Math.min(...heads)<=3,`worker ${row} head moves ${heads}`);
 }
 for(let row=0;row<8;row++)for(const facing of ['front','back'])assert.ok(!measure(row,'walking',facing,0).data.equals(measure(row,'walking',facing,WALK_CYCLE.facingStride).data),'front and back legs alternate');
});

test('brief sidesteps keep a steady heading while real turns and reversals show at once',()=>{
 const path=(...points)=>points.map(([x,y])=>({x,y}));
 assert.equal(scene.walkingDirection({x:0,y:0,direction:'front',path:path([20,0],[20,20],[20,200])}),'front');
 assert.equal(scene.walkingDirection({x:0,y:0,direction:'front',path:path([20,0],[40,0],[60,0])}),'right');
 assert.equal(scene.walkingDirection({x:0,y:0,direction:'front',path:path([0,-20],[20,-20])}),'back');
 assert.equal(scene.walkingDirection({x:0,y:0,path:path([-20,0])}),'left');
});

test('standing figure bounds stay inside the atlas and never reach a neighbour',()=>{
 assert.equal(STANDING_FRAMES.length,8);for(const [r,row]of STANDING_FRAMES.entries()){assert.equal(row.length,8);for(const [i,[x,y,w,h]]of row.entries()){
  assert.ok(x>=0&&y>=0&&x+w<=1254&&y+h<=1254&&w>50&&h>100);
  if(i)assert.ok(row[i-1][0]+row[i-1][2]<=x);
  if(r)assert.ok(STANDING_FRAMES[r-1][i][1]+STANDING_FRAMES[r-1][i][3]<=y+1);
 }}
});
