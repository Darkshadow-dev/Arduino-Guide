/* Shared bounded world for terrain, sensors, vehicles and cargo. */
(function(root){
"use strict";
const limit=88,edge=96,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function height(x,z){return .8*Math.sin(x*.11)*Math.cos(z*.09)+.35*Math.sin(z*.17)*Math.sin(x*.08);}
function normal(x,z){
 const e=.1,dx=(height(x+e,z)-height(x-e,z))/(2*e),dz=(height(x,z+e)-height(x,z-e))/(2*e);
 const n=[-dx,1,-dz],len=Math.hypot(...n);return n.map(v=>v/len);
}
function catmull(a,b,c,d,t){
 return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
}
const controls=[[0,-64],[38,-54],[64,-20],[58,30],[20,64],[-26,62],[-64,22],[-60,-26],[-28,-60]];
const road=[];
for(let i=0;i<controls.length;i++)for(let j=0;j<28;j++){
 const n=controls.length,t=j/28,p=k=>controls[(i+k+n)%n];
 road.push({x:catmull(p(-1)[0],p(0)[0],p(1)[0],p(2)[0],t),z:catmull(p(-1)[1],p(0)[1],p(1)[1],p(2)[1],t)});
}
const rail=[];
for(let i=0;i<512;i++){const a=i*2*Math.PI/512;rail.push({x:72*Math.cos(a),z:50*Math.sin(a)});}
function headings(path){
 for(let i=0;i<path.length;i++){
  const a=path[(i+path.length-1)%path.length],b=path[(i+1)%path.length];
  path[i].heading=Math.atan2(b.x-a.x,b.z-a.z);
 }
}
headings(road);headings(rail);
// Cross streets connect the circuit through a regular grid of intersections.
const streets=[],streetOffsets=[-44,-22,0,22,44];
for(const offset of streetOffsets){
 for(const axis of ["x","z"]){
  const points=[];
  for(let v=-68;v<=68;v+=2)points.push(axis==="x"?{x:v,z:offset,heading:Math.PI/2}:{x:offset,z:v,heading:0});
  streets.push(points);
 }
}
const signals=streetOffsets.flatMap(x=>streetOffsets.map(z=>({x,z})));
// The autonomous car follows rounded corners on the cross streets.
const aiControls=[[-44,0],[-40,0],[40,0],[44,4],[44,18],[40,22],[-40,22],[-44,18],[-44,4]];
const aiPath=[];
for(let i=0;i<aiControls.length;i++)for(let j=0;j<32;j++){
 const n=aiControls.length,t=j/32,p=k=>aiControls[(i+k+n)%n];
 aiPath.push({x:catmull(p(-1)[0],p(0)[0],p(1)[0],p(2)[0],t),z:catmull(p(-1)[1],p(0)[1],p(1)[1],p(2)[1],t)});
}
headings(aiPath);
function makePathSampler(path){
 const lengths=[0];
 for(let i=0;i<path.length;i++){const a=path[i],b=path[(i+1)%path.length];lengths.push(lengths[i]+Math.hypot(b.x-a.x,b.z-a.z));}
 const total=lengths[lengths.length-1];
 return {total,at(distance){
  const d=((distance%total)+total)%total;let lo=0,hi=path.length;
  while(lo+1<hi){const mid=(lo+hi)>>1;if(lengths[mid]<=d)lo=mid;else hi=mid;}
  const a=path[lo],b=path[(lo+1)%path.length],t=(d-lengths[lo])/(lengths[lo+1]-lengths[lo]);
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,heading:Math.atan2(b.x-a.x,b.z-a.z)};
 }};
}
const aiRoute=makePathSampler(aiPath);
const railLengths=[0];
for(let i=0;i<rail.length;i++){
 const a=rail[i],b=rail[(i+1)%rail.length];
 railLengths.push(railLengths[i]+Math.hypot(b.x-a.x,b.z-a.z));
}
const railLength=railLengths[railLengths.length-1];
function railAt(distance){
 const d=((distance%railLength)+railLength)%railLength;
 let lo=0,hi=rail.length;
 while(lo+1<hi){const mid=(lo+hi)>>1;if(railLengths[mid]<=d)lo=mid;else hi=mid;}
 const a=rail[lo],b=rail[(lo+1)%rail.length],t=(d-railLengths[lo])/(railLengths[lo+1]-railLengths[lo]);
 return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,heading:Math.atan2(b.x-a.x,b.z-a.z)};
}
function pathDistance(x,z,path){
 let best=Infinity;
 for(let i=0;i<path.length;i++){const p=path[i];best=Math.min(best,(p.x-x)**2+(p.z-z)**2);}
 return Math.sqrt(best);
}
let seed=731;
function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
const obstacles=[{x:-6,z:-1,type:"crate",radius:.8},{x:6,z:1,type:"crate",radius:.8},{x:0,z:7,type:"crate",radius:.8}];
for(let tries=0;tries<2400&&obstacles.length<240;tries++){
 const x=(random()*2-1)*85,z=(random()*2-1)*85;
 if(Math.hypot(x,z)<7||streetOffsets.some(v=>Math.abs(x-v)<4.2||Math.abs(z-v)<4.2)||pathDistance(x,z,road)<4.8||pathDistance(x,z,rail)<3.2)continue;
 if(obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<3.2))continue;
 const tree=random()>.22;
 obstacles.push({x,z,type:tree?"tree":"crate",radius:tree?.8:.9,scale:.8+random()*.7});
}
const beacon={x:7,z:9};
const cargoStart=[{x:2.95,z:.6},{x:-2.7,z:1.25},{x:.6,z:-3.05}];
const drop={x:2.3,z:-1.9,radius:1.05};
const checkpoints=[0,50,100,150,200].map(i=>road[i]);
function armTip(j){
 const base=(j[0]-90)*Math.PI/90,a=(j[1]-90)*Math.PI/180,b=(j[2]-90)*Math.PI/180;
 const radial=-Math.sin(a)*1.7-Math.sin(a+b)*2.35;
 return {x:radial*Math.cos(base),y:.57+Math.cos(a)*1.7+Math.cos(a+b)*2.35,z:-radial*Math.sin(base),yaw:base+(j[4]-90)*Math.PI/180};
}
root.WorkbenchWorld={limit,edge,height,normal,road,streets,signals,aiRoute,rail,railAt,railLength,obstacles,beacon,cargoStart,drop,checkpoints,armTip};
})(window);
