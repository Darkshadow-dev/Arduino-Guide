/* Shared bounded world for terrain, sensors, vehicles and cargo. */
(function(root){
"use strict";
const limit=44,edge=48,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function height(x,z){return .8*Math.sin(x*.11)*Math.cos(z*.09)+.35*Math.sin(z*.17)*Math.sin(x*.08);}
function normal(x,z){
 const e=.1,dx=(height(x+e,z)-height(x-e,z))/(2*e),dz=(height(x,z+e)-height(x,z-e))/(2*e);
 const n=[-dx,1,-dz],len=Math.hypot(...n);return n.map(v=>v/len);
}
function catmull(a,b,c,d,t){
 return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
}
const controls=[[0,-32],[19,-27],[32,-10],[29,15],[10,32],[-13,31],[-32,11],[-30,-13],[-14,-30]];
const road=[];
for(let i=0;i<controls.length;i++)for(let j=0;j<28;j++){
 const n=controls.length,t=j/28,p=k=>controls[(i+k+n)%n];
 road.push({x:catmull(p(-1)[0],p(0)[0],p(1)[0],p(2)[0],t),z:catmull(p(-1)[1],p(0)[1],p(1)[1],p(2)[1],t)});
}
const rail=[];
for(let i=0;i<256;i++){const a=i*2*Math.PI/256;rail.push({x:36*Math.cos(a),z:25*Math.sin(a)});}
function headings(path){
 for(let i=0;i<path.length;i++){
  const a=path[(i+path.length-1)%path.length],b=path[(i+1)%path.length];
  path[i].heading=Math.atan2(b.x-a.x,b.z-a.z);
 }
}
headings(road);headings(rail);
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
for(let tries=0;tries<600&&obstacles.length<74;tries++){
 const x=(random()*2-1)*42,z=(random()*2-1)*42;
 if(Math.hypot(x,z)<7||pathDistance(x,z,road)<4.8||pathDistance(x,z,rail)<3.2)continue;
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
root.WorkbenchWorld={limit,edge,height,normal,road,rail,railAt,railLength,obstacles,beacon,cargoStart,drop,checkpoints,armTip};
})(window);
