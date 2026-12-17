// Every worker identity in each pose on one floor line, for checking that
// characters keep their size when they change activity.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createCanvas,loadImage} from '@napi-rs/canvas';
globalThis.Image=class{};globalThis.devicePixelRatio=1;
const {OfficeScene}=await import('../public/office-scene.js');
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))),cases=[
 ['walk side',{action:'walking',direction:'right'}],['walk left',{action:'walking',direction:'left',walkDistance:14}],['walk front',{action:'walking',direction:'front'}],['walk back',{action:'walking',direction:'back',walkDistance:18}],
 ['stand front',{action:'standing'},'front'],['stand right',{action:'standing'},'right'],['stand left',{action:'standing'},'left'],['water',{action:'water',room:'cafeteria'},'front'],['ping-pong',{action:'pingpong',room:'game'},'right'],
 ['arcade',{action:'arcade',room:'game'},'back'],['billiards',{action:'billiards',room:'game'},'right'],['shelf',{action:'shelf-reading',room:'library'},'front'],
 ['sit front',{action:'resting',seated:true},'front'],['sit side',{action:'typing',seated:true},'right'],['coffee',{action:'coffee',seated:true,room:'cafeteria'},'front'],['thinking',{action:'typing',seated:true},'front',10500]
];
const cell=105,rowH=165,canvas=createCanvas(cases.length*cell+20,8*rowH+50),scene=new OfficeScene(canvas),c=canvas.getContext('2d');
for(const [property,ready,file]of [['sprite','spriteReady','office-workers-v1.png'],['walkSprite','walkReady','office-workers-walk-cycle-v1.png'],['seatedSprite','seatedReady','office-workers-seated-v1.png'],['directionSeated','directionSeatedReady','office-workers-seated-directions-v2.png'],['activitySprite','activityReady','office-workers-thinking-writing-v1.png'],['leisureSprite','leisureReady','office-workers-leisure-v1.png']]){
 const image=await loadImage(path.join(root,'public/assets',file));Object.defineProperty(image,'naturalWidth',{get:()=>image.width});Object.defineProperty(image,'naturalHeight',{get:()=>image.height});scene[property]=image;scene[ready]=true;
}
c.fillStyle='#e9eee8';c.fillRect(0,0,canvas.width,canvas.height);scene.scale=1;scene.hits=[];scene.speakerId=null;
for(let row=0;row<8;row++){const y=50+row*rowH+130;c.fillStyle='#b9c7ba';c.fillRect(0,y,canvas.width,1);c.fillStyle='#d98f7a';c.fillRect(0,y-97,canvas.width,1);
 for(const [i,[label,state,facing,now=1500]]of cases.entries()){const x=10+i*cell+cell/2;scene.now=now;c.fillStyle='#3d6357';c.font='12px Segoe UI';if(!row)c.fillText(label,x-30,22);
  scene.drawWorker({id:'size-'+row+'-'+i,seed:0,x,y,room:'office',walkDistance:0,...state,agent:{id:'size',name:'Fixture',colorIndex:row,status:'idle',kind:'done'},destination:{facing,seatAnchor:true}},null,null);}
}
const file=path.join(root,'output',process.argv[2]||'size-check.png');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,canvas.toBuffer('image/png'));console.log(file);
