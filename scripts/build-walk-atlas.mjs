// Builds the runtime walk cycle from the approved worker atlases. The source
// strides repeat one leading leg, so this derives the opposite step: far legs
// are shaded and front/back legs are mirrored. Every frame
// is aligned on the worker's head with feet on one line. No identity is redrawn.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createCanvas,loadImage} from '@napi-rs/canvas';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))),CELL_W=128,CELL_H=168,FLOOR=164;
// Right contact, right passing: [x,y,w,h] in the side-walk atlas.
const SIDE=[
 [[40,19,98,155],[209,19,80,155]],[[40,176,95,155],[213,174,77,157]],[[40,333,97,157],[207,331,82,159]],[[40,492,98,154],[195,491,94,155]],
 [[40,650,96,154],[207,650,83,155]],[[39,806,98,156],[211,805,77,157]],[[40,963,97,151],[207,962,81,152]],[[35,1117,100,136],[193,1115,97,138]]
];
// Figure bounds in the front/back walking atlas.
const WALK_FRAMES=[
 [[49,19,74,140],[201,20,74,139],[362,19,73,138],[520,20,72,137],[668,21,72,134],[822,20,71,136],[985,21,69,136],[1136,19,69,136]],
 [[47,171,73,144],[202,171,71,144],[366,171,73,141],[517,176,75,138],[664,171,73,141],[818,171,73,141],[983,170,68,144],[1136,169,69,144]],
 [[46,322,74,140],[200,322,74,140],[359,323,72,137],[514,324,74,136],[669,324,72,132],[824,324,72,138],[985,323,68,138],[1139,322,67,140]],
 [[40,475,84,141],[196,475,83,141],[356,474,78,141],[513,475,79,141],[666,474,78,141],[818,474,81,141],[978,476,80,139],[1132,474,80,142]],
 [[45,629,77,143],[197,629,79,143],[357,629,74,140],[511,629,79,139],[667,629,76,140],[823,628,78,140],[983,632,75,140],[1135,632,73,140]],
 [[46,785,70,147],[200,783,73,148],[360,787,78,142],[511,786,79,143],[664,785,79,144],[817,785,76,142],[982,783,71,148],[1136,783,69,148]],
 [[43,945,78,142],[201,945,75,142],[360,945,74,137],[515,944,75,138],[667,944,71,138],[819,945,76,137],[980,947,76,139],[1132,945,76,141]],
 [[40,1100,91,142],[192,1100,91,142],[351,1098,86,142],[504,1098,89,142],[664,1098,85,142],[816,1097,85,143],[975,1098,89,142],[1127,1098,89,142]]
];
async function pixels(file){const image=await loadImage(path.join(root,'public/assets',file)),c=createCanvas(image.width,image.height).getContext('2d');c.drawImage(image,0,0);return c.getImageData(0,0,image.width,image.height);}
const side=await pixels('office-workers-side-walk-v3.png'),walk=await pixels('office-workers-walk-v1.png');
const blank=()=>new Uint8ClampedArray(CELL_W*CELL_H*4),at=(x,y)=>(y*CELL_W+x)*4,solid=(p,x,y)=>x>=0&&y>=0&&x<CELL_W&&y<CELL_H&&p[at(x,y)+3]>100;
// Copies one figure, dropping colour haze and slivers of neighbouring sprites.
function figure(source,[x,y,w,h],shift=0){
 const out=blank(),left=Math.round(CELL_W/2-w/2-shift),top=FLOOR-h;
 for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){const s=((y+dy)*source.width+x+dx)*4,X=left+dx,Y=top+dy;if(source.data[s+3]<=100||X<0||X>=CELL_W)continue;out.set(source.data.subarray(s,s+4),at(X,Y));}
 return largest(out);
}
function largest(out){
 const label=new Int32Array(CELL_W*CELL_H);let best=0,size=0,next=0;
 for(let i=0;i<label.length;i++){if(label[i]||!out[i*4+3])continue;const stack=[i];label[i]=++next;let n=0;while(stack.length){const p=stack.pop(),X=p%CELL_W;n++;for(const q of [X?p-1:-1,X<CELL_W-1?p+1:-1,p-CELL_W,p+CELL_W])if(q>=0&&q<label.length&&!label[q]&&out[q*4+3]){label[q]=next;stack.push(q);}}if(n>size){size=n;best=next;}}
 for(let i=0;i<label.length;i++)if(label[i]!==best)out.fill(0,i*4,i*4+4);
 return out;
}
function headShift(a,b){let best=Infinity,at0=0;for(let s=-12;s<=12;s++){let e=0;for(let y=FLOOR-155;y<FLOOR-95;y++)for(let x=14;x<CELL_W-14;x++){const A=solid(a,x,y),B=solid(b,x+s,y);if(A!==B)e+=200;else if(A){const i=at(x,y),j=at(x+s,y);e+=Math.abs(a[i]-b[j])+Math.abs(a[i+1]-b[j+1]);}}if(e<best){best=e;at0=s;}}return at0;}
// Shading fades in below the jacket, so it has no visible edge.
const shade=(p,from,test)=>{for(let y=from;y<CELL_H;y++)for(let x=0;x<CELL_W;x++)if(p[at(x,y)+3]&&test(x,y))for(let k=0;k<3;k++)p[at(x,y)+k]*=1-.34*Math.min(1,(y-from)/14);return p;};
// The gap between striding legs; above it the front thigh crosses diagonally.
function stride(p){for(let y=FLOOR-48;y<FLOOR-4;y++){let runs=[],open=-1;for(let x=0;x<=CELL_W;x++){if(x<CELL_W&&solid(p,x,y)){if(open<0)open=x;}else if(open>=0){if(x-open>5)runs.push([open,x]);open=-1;}}for(let i=1;i<runs.length;i++){const x=(runs[i][0]+runs[i-1][1])/2;if(x>48&&x<74&&runs[i][0]-runs[i-1][1]>=2)return {y,x};}}throw new Error('No stride gap');}
const farSide=(gap,x,y)=>x<gap.x+(y<gap.y?(y-gap.y)*1.15:0);
const skin=(p,i)=>p[i]>165&&p[i+1]>80&&p[i+1]<p[i]*.84&&p[i+2]<p[i+1]*.95;
function sideCycle(row){
 const [contactBox,passingBox]=SIDE[row],contact=figure(side,contactBox),loose=figure(side,passingBox),offset=headShift(contact,loose),passing=figure(side,passingBox,offset);
 const gap=stride(contact);
 // Leg shading starts just under the hands; bare legs need a fixed hem instead.
 let hip=0;if(row===3)hip=118;else{for(let y=95;y<128;y++)for(let x=0;x<CELL_W;x++)if((x<42||x>84)&&skin(contact,at(x,y)))hip=y;hip+=4;}
 const first=shade(contact.slice(),hip,(x,y)=>farSide(gap,x,y));
 let heel=CELL_W;for(let y=FLOOR-5;y<FLOOR-1;y++)for(let x=0;x<CELL_W;x++)if(solid(passing,x,y)){heel=Math.min(heel,x);break;}
 // Every step is one complete drawing. Only the shading of the legs changes
 // between the two halves of the cycle, so no frame has a seam at the waist.
 const below=FLOOR-36,second=shade(passing.slice(),below,x=>x<heel),third=shade(contact.slice(),hip,(x,y)=>!farSide(gap,x,y)),fourth=shade(passing.slice(),below,x=>x>=heel);
 return [first,second,third,fourth];
}
const mirror=p=>{const out=blank();for(let y=0;y<CELL_H;y++)for(let x=0;x<CELL_W;x++)out.set(p.subarray(at(x,y),at(x,y)+4),at(CELL_W-1-x,y));return out;};
function facingCycle(row,column){
 const a=figure(walk,WALK_FRAMES[row][column]),hem=FLOOR-Math.round(WALK_FRAMES[row][column][3]*.285),center=CELL_W/2,reach=22,b=a.slice();
 for(let y=hem;y<CELL_H;y++)for(let x=center-reach;x<center+reach;x++)b.set(a.subarray(at(CELL_W-1-x,y),at(CELL_W-1-x,y)+4),at(x,y));
 return [a,b];
}
const canvas=createCanvas(CELL_W*12,CELL_H*8),c=canvas.getContext('2d');
for(let row=0;row<8;row++){const right=sideCycle(row);[...right,...right.map(mirror),...facingCycle(row,0),...facingCycle(row,6)].forEach((data,column)=>{const image=c.createImageData(CELL_W,CELL_H);image.data.set(data);c.putImageData(image,column*CELL_W,row*CELL_H);});}
const file=path.join(root,'public/assets/office-workers-walk-cycle-v1.png');fs.writeFileSync(file,canvas.toBuffer('image/png'));console.log(file);
