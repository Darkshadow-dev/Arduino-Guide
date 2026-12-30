/* Simulation state and movement for the shared workbench world. */
(function(root){
"use strict";
const W=root.WorkbenchWorld,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const approach=(v,amount)=>Math.sign(v)*Math.max(0,Math.abs(v)-amount);
class WorkbenchGame{
 constructor(id,model){this.id=id;this.model=model;this.reset();}
 reset(){
  this.x=0;this.z=-5;this.heading=0;
  if(this.id==="car-game"){const p=W.road[0];this.x=p.x;this.z=p.z;this.heading=p.heading;}
  if(this.id==="traffic-world"){this.x=0;this.z=-14;this.heading=0;}
  if(this.model==="train"){const p=W.railAt(0);this.x=p.x;this.z=p.z;this.heading=p.heading;}
  if(this.id==="arm-cargo"){this.x=0;this.z=0;}
  this.vx=0;this.vz=0;this.speed=0;this.slip=0;this.wheel=0;this.railDistance=0;
  this.nextCheckpoint=1;this.laps=0;this.elapsed=0;this.lights=false;this.boost=false;this.brake=false;
  this.held=-1;this.delivered=0;
  this.trafficTime=0;this.signal=0;this.aiDistance=W.aiRoute.total*.025;
  this.aiSpeed=8;this.aiCar={...W.aiRoute.at(this.aiDistance),wheel:0,lights:true};
  this.autoTrain={...W.railAt(0),railDistance:0,speed:7,wheel:0,lights:true};
  this.cargo=W.cargoStart.map(p=>({...p,y:W.height(p.x,p.z)+.305,yaw:0,vy:0,delivered:false}));
 }
 // The background vehicles run on their own even while the player edits a signal.
 stepTraffic(dt,manualSignal,trainControl=null,trainFlags=null){
  this.trafficTime+=dt;
  const phase=this.trafficTime%24;
  this.signal=manualSignal|| (phase<10?1:phase<13?2:3);
  const p=this.aiCar;
  let limit=9;
  if(this.signal!==3){
   const fx=Math.sin(p.heading),fz=Math.cos(p.heading);
   for(const s of W.signals){
    const dx=s.x-p.x,dz=s.z-p.z,ahead=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);
    if(ahead>0&&ahead<12&&side<2.8)limit=Math.min(limit,Math.sqrt(20*Math.max(0,ahead-4.6)));
   }
  }
  this.aiSpeed=clamp(this.aiSpeed+clamp(limit-this.aiSpeed,-12*dt,5*dt),0,9);
  this.aiDistance+=this.aiSpeed*dt;
  this.aiCar={...W.aiRoute.at(this.aiDistance),wheel:p.wheel+this.aiSpeed*dt*4,lights:true};
  const t=this.autoTrain;
  const target=trainControl===null?8:trainFlags?.brake?0:clamp(trainControl,-12,trainFlags?.boost?16:12);
  const change=clamp(target-t.speed,-(trainFlags?.brake?20:8)*dt,(trainFlags?.boost?9:5)*dt);
  t.lights=trainFlags?!!trainFlags.lights:true;
  t.speed+=change;
  t.railDistance+=t.speed*dt;t.wheel+=t.speed*dt*3;
  Object.assign(t,W.railAt(t.railDistance));
 }
 stepVehicle(dt,left,right,flags){
  const l=left/255,r=right/255,game=this.id==="car-game"||this.id==="traffic-world";
  this.lights=!!flags.lights;this.boost=!!flags.boost;this.brake=!!flags.brake;
  if(this.model==="train"){
   const throttle=(l+r)*.5;
   this.speed+=throttle*(this.boost?11:6)*dt;
   this.speed=approach(this.speed,(.3+.018*this.speed*this.speed+(this.brake?12:0))*dt);
   this.speed=clamp(this.speed,-16,this.boost?24:16);
   this.railDistance+=this.speed*dt;
   const p=W.railAt(this.railDistance);this.x=p.x;this.z=p.z;this.heading=p.heading;
   this.wheel+=this.speed*dt*3;this.slip=0;return;
  }
  const fx=Math.sin(this.heading),fz=Math.cos(this.heading),rx=Math.cos(this.heading),rz=-Math.sin(this.heading);
  let forward=this.vx*fx+this.vz*fz,side=this.vx*rx+this.vz*rz;
  const throttle=clamp((l+r)*.5,-1,1),steer=clamp((l-r)*.5,-1,1);
  forward+=throttle*(this.boost?17:8.5)*dt;
  forward=approach(forward,(.28+.032*forward*forward+(this.brake?(flags.handbrake?4:15):0))*dt);
  const max=this.boost?22:14;forward=clamp(forward,-8,max);
  this.vx=fx*forward+rx*side;this.vz=fz*forward+rz*side;
  if(game){
   const rate=steer*1.7*Math.min(Math.abs(forward)/3,1.25)*Math.sign(forward||1);
   this.heading+=rate*dt;
  }else this.heading+=(l-r)*1.8*dt;
  const nx=Math.sin(this.heading),nz=Math.cos(this.heading),nr=Math.cos(this.heading),ns=-Math.sin(this.heading);
  const lateral=this.vx*nr+this.vz*ns;
  const grip=this.brake&&Math.abs(steer)>.12?1.05:game&&Math.abs(steer)>.20&&Math.abs(forward)>7?1.4:4.8;
  const loss=lateral*(1-Math.exp(-grip*dt));
  this.vx-=nr*loss;this.vz-=ns*loss;
  const normal=W.normal(this.x,this.z);
  this.vx+=normal[0]*4.5*dt;this.vz+=normal[2]*4.5*dt;
  let x=this.x+this.vx*dt,z=this.z+this.vz*dt;
  if(Math.abs(x)>W.limit){x=clamp(x,-W.limit,W.limit);this.vx*=-.25;}
  if(Math.abs(z)>W.limit){z=clamp(z,-W.limit,W.limit);this.vz*=-.25;}
  const movingObstacles=this.id==="traffic-world"?[{...this.aiCar,radius:1.05},{...this.autoTrain,radius:1.7}]:[];
  for(const o of [...W.obstacles,{...W.beacon,radius:.48},...movingObstacles]){
   const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),radius=o.radius+.88;
   if(d>=radius)continue;
   const ax=d>1e-5?dx/d:1,az=d>1e-5?dz/d:0;
   x=o.x+ax*radius;z=o.z+az*radius;
   const impact=this.vx*ax+this.vz*az;
   if(impact<0){this.vx-=1.2*impact*ax;this.vz-=1.2*impact*az;}
   this.vx*=.7;this.vz*=.7;
  }
  this.x=x;this.z=z;this.speed=this.vx*nx+this.vz*nz;
  this.slip=Math.atan2(this.vx*nr+this.vz*ns,Math.max(.2,Math.abs(this.speed)))*180/Math.PI;
  this.wheel+=this.speed*dt*4;
  if(game){
   this.elapsed+=dt;const p=W.checkpoints[this.nextCheckpoint];
   if(Math.hypot(this.x-p.x,this.z-p.z)<3.2){
    if(this.nextCheckpoint===0)this.laps++;
    this.nextCheckpoint=(this.nextCheckpoint+1)%W.checkpoints.length;
   }
  }
 }
 stepCargo(dt,joints){
  const tip=W.armTip(joints),closed=joints[3]>=110,open=joints[3]<90;
  if(this.held>=0&&open){
   const c=this.cargo[this.held];c.vy=0;this.held=-1;
  }
  if(this.held<0&&closed){
   let best=-1,dist=.9;
   this.cargo.forEach((c,i)=>{
    const d=Math.hypot(c.x-tip.x,c.y-tip.y,c.z-tip.z);
    if(!c.delivered&&d<dist){best=i;dist=d;}
   });
   if(best>=0)this.held=best;
  }
  this.cargo.forEach((c,i)=>{
   if(i===this.held){c.x=tip.x;c.y=tip.y;c.z=tip.z;c.yaw=tip.yaw;c.vy=0;return;}
   const floor=W.height(c.x,c.z)+.305;
   if(c.y>floor+.001){c.vy-=9.8*dt;c.y=Math.max(floor,c.y+c.vy*dt);}
   else{c.y=floor;c.vy=0;}
   if(!c.delivered&&c.y<=floor+.001&&Math.hypot(c.x-W.drop.x,c.z-W.drop.z)<W.drop.radius){
    c.delivered=true;this.delivered++;
   }
  });
  this.tip=tip;
 }
 cargoRange(joints){
  const p=W.armTip(joints);let d=4;
  this.cargo.forEach((c,i)=>{if(!c.delivered&&i!==this.held)d=Math.min(d,Math.hypot(c.x-p.x,c.y-p.y,c.z-p.z));});
  return this.held>=0?0:d;
 }
 distanceRay(position=this){
  const dx=Math.sin(position.heading),dz=Math.cos(position.heading),ox=position.x+dx*1.06,oz=position.z+dz*1.06;
  let range=16;
  if(dx>1e-6)range=Math.min(range,(W.limit-ox)/dx);
  if(dx< -1e-6)range=Math.min(range,(-W.limit-ox)/dx);
  if(dz>1e-6)range=Math.min(range,(W.limit-oz)/dz);
  if(dz< -1e-6)range=Math.min(range,(-W.limit-oz)/dz);
  const traffic=this.id==="traffic-world"?[this.aiCar,{...this.autoTrain,radius:1.7}].filter(o=>o!==position).map(o=>({...o,radius:o.radius||1.05})):[];
  for(const o of [...W.obstacles,{...W.beacon,radius:.48},...traffic]){
   const rx=ox-o.x,rz=oz-o.z,b=rx*dx+rz*dz,c=rx*rx+rz*rz-o.radius*o.radius,disc=b*b-c;
   if(c<0)range=0;else if(disc>=0){const t=-b-Math.sqrt(disc);if(t>=0)range=Math.min(range,t);}
  }
  range=clamp(range,0,16);
  return {distance:Math.max(2,Math.round(range*25)),hit:{from:[ox,oz],to:[ox+dx*range,oz+dz*range]}};
 }
}
root.WorkbenchGame=WorkbenchGame;
})(window);
