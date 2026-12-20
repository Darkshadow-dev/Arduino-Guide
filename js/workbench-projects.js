(() => {
"use strict";
const params=new URLSearchParams(location.search);
const board2=params.get("board2")==="esp32:esp32:esp32"?"esp32:esp32:esp32":"arduino:avr:uno";
const esp=board2.startsWith("esp32");
const frames={1:document.getElementById("boardOne"),2:document.getElementById("boardTwo")};
const outputs={1:{},2:{}};
const example=WorkbenchTemplates.catalog.find(e=>e.id===params.get("example")) ||
  WorkbenchTemplates.catalog.find(e=>e.model===params.get("model")) || WorkbenchTemplates.catalog[0];
const choice=document.getElementById("modelChoice");
choice.value=example.model;
const joystick=document.getElementById("joystickControl");
joystick.hidden=!example.id.endsWith("joystick");
const pad=document.getElementById("joystickPad");
let joyX=0,joyY=0;
function sendJoystick(){
  pad.querySelector("span").style.transform="translate(calc(-50% + "+joyX+"px),calc(-50% + "+joyY+"px))";
  pad.setAttribute("aria-valuenow",String(joyX));
  frames[1].contentWindow?.postMessage({type:"GSE_WORKBENCH_JOYSTICK",x:joyX,y:joyY},location.origin);
}
function setJoystick(x,y){
  const length=Math.hypot(x,y),factor=length>25?25/length:1;
  joyX=Math.round(x*factor);joyY=Math.round(y*factor);sendJoystick();
}
function pointJoystick(e){
  const r=pad.getBoundingClientRect();
  setJoystick(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
}
pad.addEventListener("pointerdown",e=>{pad.setPointerCapture(e.pointerId);pointJoystick(e);});
pad.addEventListener("pointermove",e=>{if(pad.hasPointerCapture(e.pointerId))pointJoystick(e);});
for(const type of ["pointerup","pointercancel","lostpointercapture","blur"])pad.addEventListener(type,()=>setJoystick(0,0));
pad.addEventListener("keydown",e=>{
  const delta={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[e.key];
  if(delta){e.preventDefault();setJoystick(joyX+delta[0],joyY+delta[1]);}
  if(e.key==="Home"||e.key==="Escape"){e.preventDefault();setJoystick(0,0);}
});
pad.addEventListener("keyup",e=>{if(e.key.startsWith("Arrow"))setJoystick(0,0);});
for(const node of [1,2]){
  const frame=frames[node],name=node===2&&esp?"ESP32":"Arduino Uno";
  document.getElementById(node===1?"boardOneTitle":"boardTwoTitle").textContent=name+" · "+(node===1?"A":"B");
  frame.title=name+" simulator";
  frame.addEventListener("load",()=>{if(node===1)sendJoystick();});
  const url=new URL("Arduino Uno.html",location.href);
  for(const [k,v] of Object.entries({gse:params.get("gse"+node)||"",board:node===1?"arduino:avr:uno":board2,node,embed:"1",simVersion:"1.5.26"}))url.searchParams.set(k,v);
  frame.src=url.href;
}
const panelButtons=Array.from(document.querySelectorAll("[data-board][data-panel]"));
for(const button of panelButtons)button.addEventListener("click",()=>{
  frames[button.dataset.board].contentWindow.postMessage({type:"GSE_WORKBENCH_PANEL",panel:button.dataset.panel},location.origin);
});
const bridge=document.getElementById("serialBridgeToggle");
const bridgeStatus=document.getElementById("bridgeStatus");
window.addEventListener("message",event=>{
  if(event.origin!==location.origin)return;
  const data=event.data;
  if(!data||!frames[data.node]||event.source!==frames[data.node].contentWindow)return;
  if(data.type==="GSE_WORKBENCH_OUTPUT"&&Number.isFinite(data.pin)&&Number.isFinite(data.value)){
    outputs[data.node][data.kind+":"+data.pin]=data.value;
  }else if(data.type==="GSE_WORKBENCH_PANEL"){
    panelButtons.filter(b=>b.dataset.board===String(data.node)).forEach(b=>{
      b.setAttribute("aria-pressed",String(b.dataset.panel===data.panel&&data.open));
    });
  }else if(data.type==="GSE_SOFTSERIAL_TX"&&bridge.checked){
    const other=data.node=="1"?2:1;
    frames[other].contentWindow.postMessage({type:"GSE_SOFTSERIAL_RX",text:data.text},location.origin);
    bridgeStatus.textContent="Virtual serial sent to board "+other+".";
  }
});
bridge.addEventListener("change",()=>{
  bridgeStatus.textContent=bridge.checked?"Bridge ready. Physical wiring and baud rates are not checked.":"Virtual serial bridge paused.";
});
const picker=document.getElementById("exampleChoice");
const exampleStatus=document.getElementById("exampleStatus");
for(const item of WorkbenchTemplates.catalog){
  const option=document.createElement("option");option.value=item.id;option.textContent=item.name;picker.append(option);
}
picker.value=example.id;
function describe(){exampleStatus.textContent=WorkbenchTemplates.catalog.find(e=>e.id===picker.value).description;}
picker.addEventListener("change",describe);describe();
document.getElementById("loadExampleButton").addEventListener("click",async e=>{
  const button=e.currentTarget;
  if(!navigator.onLine||localStorage.getItem("workspace")==="on"){
    exampleStatus.textContent="Loading a new simulation needs an online workspace.";return;
  }
  const template=WorkbenchTemplates.get(picker.value,esp);
  const api=(location.hostname==="localhost"||location.hostname==="127.0.0.1")?"http://127.0.0.1:5000":"https://arduino-guide-6.onrender.com";
  button.disabled=true;exampleStatus.textContent="Preparing both sketches…";
  try{
    const tokens=await Promise.all(template.sketches.map(async(code,i)=>{
      const response=await fetch(api+"/create",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code,name:template.id+"-board-"+(i+1),board:i===0?"arduino:avr:uno":board2})});
      const data=await response.json();
      if(!response.ok||!data.success||!data.token)throw new Error(data.error||data.output||"Could not create the simulation.");
      return data.token;
    }));
    const url=new URL(location.href);
    url.searchParams.set("gse1",tokens[0]);url.searchParams.set("gse2",tokens[1]);
    url.searchParams.set("model",template.model);url.searchParams.set("example",template.id);
    location.replace(url.href);
  }catch(error){exampleStatus.textContent="Could not load example: "+error.message;button.disabled=false;}
});
const test=document.getElementById("testMode"),mapping=document.getElementById("outputMappings");
const configs={
  car:[["Left motor",1,5,4],["Right motor",2,esp?25:6,esp?26:4]],
  rover:[["Left motor",1,5,4],["Right motor",2,esp?25:6,esp?26:4]],
  arm:[["Base joint",1,9,-1],["Shoulder",2,esp?18:10,-1],["Elbow",2,esp?19:11,-1],["Gripper",2,esp?21:12,-1]]
};
let bindings=[];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function selectOption(text,value){const o=document.createElement("option");o.textContent=text;o.value=value;return o;}
function pins(node){return node===2&&esp?[0,2,4,5,12,13,14,15,16,17,18,19,21,22,23,25,26,27,32,33]:Array.from({length:14},(_,i)=>i);}
function buildMappings(){
  bindings=configs[choice.value].map(([name,node,pin,direction])=>({name,node,pin,direction,manual:choice.value==="arm"?90:0}));
  mapping.replaceChildren();
  bindings.forEach(b=>{
    const row=document.createElement("div");row.className="outputRow";
    const label=document.createElement("strong");label.textContent=b.name;
    const board=document.createElement("select");board.setAttribute("aria-label",b.name+" board");
    board.append(selectOption("Board A",1),selectOption("Board B",2));board.value=b.node;
    const pin=document.createElement("select");pin.setAttribute("aria-label",b.name+" output pin");
    const dir=choice.value==="arm"?null:document.createElement("select");
    function fill(){
      pin.replaceChildren(...pins(b.node).map(i=>selectOption("Pin "+i,i)));
      if(!pins(b.node).includes(b.pin))b.pin=pins(b.node)[0];
      pin.value=b.pin;
      if(dir){
        dir.replaceChildren(selectOption("Forward only",-1),...pins(b.node).filter(i=>i!==b.pin).map(i=>selectOption("Direction "+i,i)));
        if(!pins(b.node).includes(b.direction)||b.direction===b.pin)b.direction=-1;
        dir.value=b.direction;
      }
    }
    fill();
    board.addEventListener("change",()=>{b.node=Number(board.value);fill();});
    pin.addEventListener("change",()=>{b.pin=Number(pin.value);fill();});
    row.append(label,board,pin);
    if(dir){dir.className="directionSelect";dir.setAttribute("aria-label",b.name+" direction pin");dir.addEventListener("change",()=>{b.direction=Number(dir.value);});row.append(dir);}
    const slider=document.createElement("input");slider.type="range";slider.min=choice.value==="arm"?0:-255;slider.max=choice.value==="arm"?180:255;
    slider.value=b.manual;slider.hidden=!test.checked;slider.setAttribute("aria-label",b.name+" manual test");
    slider.addEventListener("input",()=>{b.manual=Number(slider.value);});
    const value=document.createElement("output");b.readout=value;row.append(slider,value);mapping.append(row);
  });
}
function readBinding(b){
  if(test.checked)return b.manual;
  const values=outputs[b.node];
  if(choice.value==="arm")return values["servo:"+b.pin]??((values["pwm:"+b.pin]??0)*180/255);
  let speed=values["pwm:"+b.pin]??0;
  if(b.direction>=0&&(values["pwm:"+b.direction]??0)>0)speed=-speed;
  return speed;
}
const driveControls=document.getElementById("driveControls");
const driveKeys=new Set();
function updateDriveControls(){
  driveControls.hidden=!test.checked||choice.value==="arm";
  driveKeys.clear();
  driveControls.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed","false"));
}
test.addEventListener("change",()=>{
  mapping.querySelectorAll('input[type="range"]').forEach(e=>e.hidden=!test.checked);
  updateDriveControls();
});
const driveKeyMap={ArrowUp:"forward",w:"forward",ArrowDown:"reverse",s:"reverse",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
function setDrive(key,active){
  if(active)driveKeys.add(key);else driveKeys.delete(key);
  driveControls.querySelectorAll("[data-drive]").forEach(b=>b.setAttribute("aria-pressed",String(driveKeys.has(b.dataset.drive))));
}
for(const button of driveControls.querySelectorAll("[data-drive]")){
  const key=button.dataset.drive;
  button.addEventListener("pointerdown",e=>{
    e.preventDefault();driveControls.focus();button.setPointerCapture(e.pointerId);setDrive(key,true);
  });
  for(const event of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(event,()=>setDrive(key,false));
}
driveControls.addEventListener("keydown",e=>{
  const key=driveKeyMap[e.key]||driveKeyMap[e.key.toLowerCase()];
  if(key){e.preventDefault();setDrive(key,true);}
});
driveControls.addEventListener("keyup",e=>{
  const key=driveKeyMap[e.key]||driveKeyMap[e.key.toLowerCase()];
  if(key){e.preventDefault();setDrive(key,false);}
});
driveControls.addEventListener("focusout",e=>{if(!driveControls.contains(e.relatedTarget))updateDriveControls();});
window.addEventListener("blur",()=>{driveKeys.clear();});
function manualDrive(){
  const forward=Number(driveKeys.has("forward"))-Number(driveKeys.has("reverse"));
  const turn=Number(driveKeys.has("right"))-Number(driveKeys.has("left"));
  return [clamp((forward+turn)*190,-255,255),clamp((forward-turn)*190,-255,255)];
}
updateDriveControls();
let paused=false,last=0,x=0,z=-5,heading=0,wheel=0,joints=[90,90,90,90],trail=[];
const follow=document.getElementById("followCamera");
document.getElementById("pauseStage").addEventListener("click",e=>{paused=!paused;e.target.textContent=paused?"Resume world":"Pause world";});
function reset(){x=0;z=-5;heading=0;wheel=0;joints=[90,90,90,90];trail=[];}
document.getElementById("resetStage").addEventListener("click",reset);
const canvas=document.getElementById("projectCanvas"), ctx=canvas.getContext("2d");
let width=0,height=0,faces=[];
function rotateY(p,a){const c=Math.cos(a),s=Math.sin(a);return [p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c];}
let viewX=0,viewZ=0,viewScale=1,viewY=.65;
function camera(p){
  const q=rotateY([p[0]-viewX,p[1],p[2]-viewZ],-.72);
  return [q[0],q[1]*.87-q[2]*.49,q[1]*.49+q[2]*.87];
}
function project(p){const q=camera(p);return [width/2+q[0]*viewScale,height*viewY-q[1]*viewScale,q[2]];}
function polygon(points,color){
  const projected=points.map(project);
  faces.push({points:projected,color,depth:projected.reduce((n,p)=>n+p[2],0)/projected.length});
}
function box(center,size,color,transform=p=>p){
  const [a,b,c]=size.map(n=>n/2);
  const v=[[-a,-b,-c],[a,-b,-c],[a,b,-c],[-a,b,-c],[-a,-b,c],[a,-b,c],[a,b,c],[-a,b,c]].map(p=>transform(p.map((n,i)=>n+center[i])));
  for(const [indices,shade] of [[[0,1,2,3],.75],[[4,5,6,7],.9],[[0,4,7,3],.7],[[1,5,6,2],.82],[[3,2,6,7],1.15],[[0,1,5,4],.6]]){
    const rgb=color.match(/\w\w/g).map(h=>clamp(Math.round(parseInt(h,16)*shade),0,255));
    polygon(indices.map(i=>v[i]),"rgb("+rgb.join(",")+")");
  }
}
function wheelModel(cx,cz,transform){
  const radius=.36, half=.13, n=16;
  const point=(side,i)=>transform([cx+side*half,.38+radius*Math.sin(i*2*Math.PI/n),cz+radius*Math.cos(i*2*Math.PI/n)]);
  for(let i=0;i<n;i++)polygon([point(-1,i),point(-1,i+1),point(1,i+1),point(1,i)],"#26343d");
  for(const side of [-1,1]){
    const spin=p=>{
      const dy=p[1]-.38,dz=p[2]-cz,c=Math.cos(wheel),s=Math.sin(wheel);
      return transform([p[0],.38+dy*c-dz*s,cz+dy*s+dz*c]);
    };
    box([cx+side*(half+.012),.38,cz],[.025,.43,.06],"#a0b6bd",spin);
  }
  polygon(Array.from({length:n},(_,i)=>point(-1,i)),"#617983");
  polygon(Array.from({length:n},(_,i)=>point(1,i)),"#617983");
}
function armTransform(origin,base,angle){
  return p=>{const c=Math.cos(angle),s=Math.sin(angle);const q=[p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]];
    return rotateY(q,base).map((v,i)=>v+origin[i]);};
}
// A flat world with projected scenery and a differential-drive vehicle.
const scenery=[[-9,-8,"tree"],[8,-9,"tree"],[-10,4,"tree"],[10,6,"tree"],[-5,9,"tree"],[3,10,"tree"],[-6,-1,"block"],[6,1,"block"],[0,7,"block"]];
let trailClock=0,hudClock=0;
function ground(){
  const corners=[[-15,0,-15],[15,0,-15],[15,0,15],[-15,0,15]].map(project);
  ctx.beginPath();corners.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
  ctx.closePath();ctx.fillStyle="#24433c";ctx.fill();ctx.strokeStyle="#69a895";ctx.lineWidth=2;ctx.stroke();
  ctx.strokeStyle="#36554a";ctx.lineWidth=1;
  for(let i=-14;i<=14;i++){
    for(const ends of [[[i,0,-15],[i,0,15]],[[-15,0,i],[15,0,i]]]){
      const [a,b]=ends.map(project);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
    }
  }
  if(choice.value!=="arm"&&trail.length){
    ctx.strokeStyle="#e0b56d";ctx.lineWidth=2;ctx.beginPath();
    trail.forEach((p,i)=>{const q=project([p[0],.02,p[1]]);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);});ctx.stroke();
  }
}
function drawScenery(){
  for(const [sx,sz,type] of scenery){
    if(type==="tree"){
      box([sx,.38,sz],[.22,.76,.22],"#896643");
      box([sx,1.05,sz],[.85,.9,.85],"#4f9b71");
      box([sx,1.55,sz],[.55,.35,.55],"#65b681");
    }else{
      box([sx,.24,sz],[1.1,.48,1.1],"#b48253");
      box([sx,.5,sz],[.9,.07,.9],"#e1af69");
    }
  }
}
function miniMap(){
  const size=Math.min(88,width*.25,height*.3),left=width-size-10,top=height-size-10;
  ctx.fillStyle="#10242ddd";ctx.fillRect(left,top,size,size);
  ctx.strokeStyle="#5f8e83";ctx.strokeRect(left,top,size,size);
  const mx=v=>left+(v+15)/30*size,mz=v=>top+(v+15)/30*size;
  ctx.fillStyle="#729a7a";for(const [sx,sz] of scenery)ctx.fillRect(mx(sx)-2,mz(sz)-2,4,4);
  ctx.save();ctx.translate(mx(x),mz(z));ctx.rotate(-heading);
  ctx.fillStyle="#6ce7d3";ctx.beginPath();ctx.moveTo(0,6);ctx.lineTo(-4,-4);ctx.lineTo(4,-4);ctx.closePath();ctx.fill();ctx.restore();
}
function draw(time){
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  if(rect.width&&rect.height&&(width!==rect.width||height!==rect.height)){
    width=rect.width;height=rect.height;canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  const dt=last?Math.min((time-last)/1000,.05):0;last=time;
  if(width&&height){
    const arm=choice.value==="arm";
    const values=test.checked&&!arm&&driveKeys.size?manualDrive():bindings.map(readBinding);
    bindings.forEach((b,i)=>{const text=Math.round(values[i])+(arm?"°":" PWM");if(b.readout.textContent!==text)b.readout.textContent=text;});
    if(!paused){
      if(arm)joints=values.map((v,i)=>joints[i]+(v-joints[i])*Math.min(1,dt*8));
      else{
        const left=values[0]/255,right=values[1]/255;
        heading+=(left-right)*dt*1.8;
        const distance=(left+right)*.5*dt*2.5;
        const nx=clamp(x+Math.sin(heading)*distance,-13.8,13.8);
        const nz=clamp(z+Math.cos(heading)*distance,-13.8,13.8);
        const blocked=scenery.some(([sx,sz])=>Math.hypot(nx-sx,nz-sz)<1.25);
        if(!blocked){x=nx;z=nz;}
        wheel+=distance*4;trailClock+=dt;
        if(trailClock>.15&&Math.abs(distance)>.0001){
          trailClock=0;trail.push([x,z]);if(trail.length>600)trail.shift();
        }
      }
    }
    hudClock+=dt;
    if(hudClock>.2){
      hudClock=0;
      canvas.dataset.worldX=x.toFixed(3);canvas.dataset.worldZ=z.toFixed(3);
      document.getElementById("worldPosition").textContent=arm
        ?"Base "+Math.round(joints[0])+"° · Shoulder "+Math.round(joints[1])+"° · Elbow "+Math.round(joints[2])+"° · Gripper "+Math.round(joints[3])+"°"
        :"Position X "+x.toFixed(1)+" · Z "+z.toFixed(1)+" · Heading "+Math.round(((heading*180/Math.PI)%360+360)%360)+"°";
    }
    viewX=arm?0:follow.checked?x:0;viewZ=arm?0:follow.checked?z:0;
    viewScale=arm?Math.min(width/9,height/5.8):follow.checked?Math.min(width/10,height/7):Math.min(width/44,height/25);
    viewY=arm ? .68 : follow.checked ? .65 : .57;
    const bg=ctx.createLinearGradient(0,0,0,height);bg.addColorStop(0,"#203746");bg.addColorStop(1,"#10212a");ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
    ground();faces=[];
    if(arm){
      box([0,.16,0],[1.5,.3,1.5],"#467383");
      const base=(joints[0]-90)*Math.PI/90;
      box([0,.43,0],[.85,.3,.85],"#2aa99f",p=>rotateY(p,base));
      let origin=[0,.58,0],angle=(joints[1]-90)*Math.PI/180;
      for(let i=0;i<2;i++){
        const transform=armTransform(origin,base,angle+Math.PI/2);
        box([.85,0,0],[1.7,.25,.35],i?"#52c9b4":"#e0a650",transform);
        box([0,0,0],[.38,.38,.44],"#547786",transform);
        origin=transform([1.7,0,0]);
        if(i===0)angle+=(joints[2]-90)*Math.PI/180;
      }
      const grip=armTransform(origin,base,angle+Math.PI/2),gap=.13+(joints[3]||0)/180*.3;
      box([.22,0,0],[.45,.16,.4],"#67919c",grip);
      for(const side of [-1,1])box([.55,0,side*gap],[.42,.12,.12],"#e4b568",grip);
    }else{
      drawScenery();
      const transform=p=>rotateY(p,heading).map((v,i)=>v+[x,0,z][i]);
      box([0,.48,0],[1.5,.28,2.1],"#2a9e9a",transform);
      box([0,.79,-.15],[1.02,.35,1.15],"#55c7b7",transform);
      box([0,1.02,.1],[.75,.16,.55],"#456c7c",transform);
      for(const side of [-1,1])for(const zz of choice.value==="rover"?[-.8,0,.8]:[-.72,.72])wheelModel(side*.82,zz,transform);
    }
    faces.sort((a,b)=>a.depth-b.depth);
    for(const f of faces){ctx.beginPath();f.points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=f.color;ctx.fill();ctx.strokeStyle="#14252d88";ctx.stroke();}
    ctx.fillStyle="#c0e4dc";ctx.font="12px Arial";ctx.fillText(paused?"Motion paused":test.checked?"Manual test":"Live simulated outputs",12,20);
    if(!arm)miniMap();
  }
  requestAnimationFrame(draw);
}
follow.closest("label").hidden=choice.value==="arm";
buildMappings();requestAnimationFrame(draw);
})();
