(() => {
"use strict";
const params=new URLSearchParams(location.search);
const board2=params.get("board2")==="esp32:esp32:esp32"?"esp32:esp32:esp32":"arduino:avr:uno";
const esp=board2.startsWith("esp32");
const frames={1:document.getElementById("boardOne"),2:document.getElementById("boardTwo")};
const outputs={1:{},2:{}};
const example=WorkbenchTemplates.get(params.get("example")||params.get("model"),esp);
const choice=document.getElementById("modelChoice");choice.value=example.model;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const inputs={1:{pot:512,buttons:{7:0,8:0}},2:{pot:512,buttons:esp?{32:0,33:0}:{7:0,8:0}}};
let joyX=0,joyY=0,distance=40;
function sendInputs(node){
 const input=inputs[node],analog=node===2&&esp?{34:Math.round(input.pot*4095/1023)}:{A0:input.pot};
 if(node===1){analog.A1=clamp(Math.round(512+joyX/25*511),0,1023);analog.A2=clamp(Math.round(512+joyY/25*511),0,1023);}
 frames[node].contentWindow?.postMessage({type:"GSE_WORKBENCH_INPUTS",analog,digital:input.buttons,distance},location.origin);
}
const pad=document.getElementById("joystickPad");
function setJoystick(x,y){
 const len=Math.hypot(x,y),f=len>25?25/len:1;
 joyX=Math.round(x*f);joyY=Math.round(y*f);
 pad.querySelector(".stick").style.transform="translate(calc(-50% + "+(joyX*1.8)+"px),calc(-50% + "+(joyY*1.8)+"px))";
 sendInputs(1);
}
function point(e){const r=pad.getBoundingClientRect();setJoystick((e.clientX-r.left-r.width/2)*50/r.width,(e.clientY-r.top-r.height/2)*50/r.height);}
pad.addEventListener("pointerdown",e=>{pad.setPointerCapture(e.pointerId);point(e);});
pad.addEventListener("pointermove",e=>{if(pad.hasPointerCapture(e.pointerId))point(e);});
for(const event of ["pointerup","pointercancel","lostpointercapture"])pad.addEventListener(event,()=>setJoystick(0,0));
const keys=new Set(),keyMap={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
function keyboardStick(){setJoystick((Number(keys.has("right"))-Number(keys.has("left")))*25,(Number(keys.has("down"))-Number(keys.has("up")))*25);}
window.addEventListener("keydown",e=>{
 const key=keyMap[e.key]||keyMap[e.key.toLowerCase()];
 if(!key||e.ctrlKey||e.metaKey||e.altKey||(e.target instanceof Element&&!pad.contains(e.target)&&e.target.closest("input,select,textarea,summary")))return;
 e.preventDefault();keys.add(key);keyboardStick();
});
window.addEventListener("keyup",e=>{const key=keyMap[e.key]||keyMap[e.key.toLowerCase()];if(key&&keys.delete(key))keyboardStick();});
window.addEventListener("blur",()=>{keys.clear();setJoystick(0,0);document.querySelectorAll("[data-input]").forEach(b=>setButton(b,0));});
for(const node of [1,2]){
 const name=node===2&&esp?"ESP32":"Arduino Uno";
 document.getElementById(node===1?"boardOneTitle":"boardTwoTitle").textContent=name+" · "+(node===1?"A":"B");
 const frame=frames[node];
 frame.addEventListener("load",()=>sendInputs(node));
 const url=new URL("Arduino Uno.html",location.href);
 for(const [k,v] of Object.entries({gse:params.get("gse"+node)||"",board:node===1?"arduino:avr:uno":board2,node,embed:"1",simVersion:"1.5.27"}))url.searchParams.set(k,v);
 frame.src=url.href;
 const pot=document.getElementById("pot"+node);
 pot.addEventListener("input",()=>{inputs[node].pot=Number(pot.value);document.getElementById("potValue"+node).textContent=pot.value;sendInputs(node);});
}
function setButton(b,active){
 const [node,original]=b.dataset.input.split(":").map(Number);
 const pin=node===2&&esp?(original===7?32:33):original;
 inputs[node].buttons[pin]=active;b.setAttribute("aria-pressed",String(!!active));sendInputs(node);
}
for(const b of document.querySelectorAll("[data-input]")){
 b.setAttribute("aria-pressed","false");
 b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);setButton(b,1);});
 for(const event of ["pointerup","pointercancel","lostpointercapture","blur"])b.addEventListener(event,()=>setButton(b,0));
 b.addEventListener("keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();setButton(b,1);}});
 b.addEventListener("keyup",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();setButton(b,0);}});
}
if(example.id==="lights-fade"){
 const led=document.querySelector('[data-led="1:13"]');
 led.dataset.led="1:5";led.title="PWM D5";
}
if(esp)document.querySelectorAll('[data-led^="2:"]').forEach((led,i)=>{const pin=[2,22,23][i];led.dataset.led="2:"+pin;led.title="GPIO "+pin;});
document.querySelectorAll("[data-led]").forEach((led,i)=>{led.style.setProperty("--led",["#63e6b7","#ffbd68","#72aaff"][i%3]);});
const distanceInput=document.getElementById("distance");
document.getElementById("distanceCard").hidden=example.id!=="rover-distance";
for(const b of document.querySelectorAll("[data-input]")){
 const [node,pin]=b.dataset.input.split(":");
 const actual=node==="2"&&esp?(pin==="7"?32:33):pin;
 b.textContent+=(node==="2"&&esp?" · GPIO ":" · D")+actual;
}
distanceInput.addEventListener("input",()=>{distance=Number(distanceInput.value);document.getElementById("distanceValue").textContent=distance+" cm";sendInputs(1);});
const bridge=document.getElementById("serialBridgeToggle"),bridgeStatus=document.getElementById("bridgeStatus");
bridge.addEventListener("change",()=>{bridgeStatus.textContent=bridge.checked?"Virtual serial bridge ready.":"Virtual serial bridge paused.";});
window.addEventListener("message",event=>{
 if(event.origin!==location.origin)return;
 const d=event.data;if(!d||!frames[d.node]||event.source!==frames[d.node].contentWindow)return;
 if(d.type==="GSE_WORKBENCH_OUTPUT"&&Number.isFinite(d.pin)&&Number.isFinite(d.value)){
  outputs[d.node][d.kind+":"+d.pin]=d.value;
  if(d.kind==="pwm")document.querySelectorAll('[data-led="'+d.node+':'+d.pin+'"]').forEach(led=>led.classList.toggle("active",d.value>0));
 }else if(d.type==="GSE_WORKBENCH_STATUS"){
  const s=document.getElementById("status"+d.node);s.textContent=d.text;s.className="boardStatus "+(d.level||"");s.title=d.text;
  if(d.level==="ready"&&/running/i.test(d.text))sendInputs(Number(d.node));
 }else if(d.type==="GSE_WORKBENCH_LOG"){
  const c=document.getElementById("console"+d.node);c.textContent=(c.textContent+d.text).slice(-12000);
 }else if(d.type==="GSE_SOFTSERIAL_TX"&&bridge.checked){
  const other=Number(d.node)===1?2:1;
  frames[other].contentWindow.postMessage({type:"GSE_SOFTSERIAL_RX",text:d.text},location.origin);
 }
});
const picker=document.getElementById("exampleChoice"),exampleStatus=document.getElementById("exampleStatus");
for(const group of [...new Set(WorkbenchTemplates.catalog.map(e=>e.group))]){
 const opt=document.createElement("optgroup");opt.label=group;
 for(const item of WorkbenchTemplates.catalog.filter(e=>e.group===group)){
  const o=document.createElement("option");o.value=item.id;o.textContent=item.name;opt.append(o);
 }
 picker.append(opt);
}
picker.value=example.id;
function describe(){exampleStatus.textContent=WorkbenchTemplates.get(picker.value,esp).description;}
picker.addEventListener("change",describe);describe();
document.getElementById("loadExampleButton").addEventListener("click",async e=>{
 const button=e.currentTarget;
 if(!navigator.onLine||localStorage.getItem("workspace")==="on"){exampleStatus.textContent="Loading a new simulation requires an online workspace.";return;}
 const template=WorkbenchTemplates.get(picker.value,esp);
 const api=["localhost","127.0.0.1"].includes(location.hostname)?"http://127.0.0.1:5000":"https://arduino-guide-6.onrender.com";
 button.disabled=true;exampleStatus.textContent="Preparing both sketches…";
 try{
  const tokens=await Promise.all(template.sketches.map(async(code,i)=>{
   const response=await fetch(api+"/create",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code,name:template.id+"-board-"+(i+1),board:i===0?"arduino:avr:uno":board2})});
   const data=await response.json();if(!response.ok||!data.success||!data.token)throw new Error(data.error||data.output||"Could not create simulation.");
   return data.token;
  }));
  const url=new URL(location.href);
  url.searchParams.set("gse1",tokens[0]);url.searchParams.set("gse2",tokens[1]);url.searchParams.set("model",template.model);url.searchParams.set("example",template.id);
  location.replace(url.href);
 }catch(error){exampleStatus.textContent="Could not load example: "+error.message;button.disabled=false;}
});
const configs={
 car:[["pwm",1,5,4],["pwm",2,esp?25:6,esp?26:4]],
 rover:[["pwm",1,5,4],["pwm",2,esp?25:6,esp?26:4]],
 arm:[["servo",1,9],["servo",2,esp?18:10],["servo",2,esp?19:11],["servo",2,esp?21:12]],
 lights:[["pwm",1,example.id==="lights-fade"?5:13],["pwm",2,esp?22:12],["pwm",2,esp?23:11]]
};
let bindings=[];
function resolveBindings(){return configs[choice.value];}
function readBinding([kind,node,pin,dir]){
 const v=outputs[node];
 if(kind==="servo")return v[kind+":"+pin]??90;
 const speed=v[kind+":"+pin]??0;
 return dir!==undefined&&(v["pwm:"+dir]??0)>0?-speed:speed;
}
let renderedAt=0;
let paused=false,last=0,x=0,z=-5,heading=0,wheel=0,joints=[90,90,90,90],trail=[];
const follow=document.getElementById("followCamera");
document.getElementById("pauseStage").addEventListener("click",e=>{paused=!paused;e.target.textContent=paused?"Resume world":"Pause world";});
function reset(){x=0;z=-5;heading=0;wheel=0;joints=[90,90,90,90];trail=[];}
document.getElementById("resetStage").addEventListener("click",reset);
let canvas=document.getElementById("projectCanvas");
let sceneRenderer=window.WorkbenchScene?.create(canvas)||null;
// A failed WebGL initialization can still reserve the canvas context.
if(!sceneRenderer){
 const replacement=canvas.cloneNode(false);
 canvas.replaceWith(replacement);canvas=replacement;
}
const ctx=sceneRenderer?null:canvas.getContext("2d");
if(sceneRenderer){
 const badge=document.querySelector(".stageBadge");
 canvas.addEventListener("webglcontextlost",event=>{event.preventDefault();badge.textContent="3D view paused";});
 canvas.addEventListener("webglcontextrestored",()=>{
  sceneRenderer=window.WorkbenchScene.create(canvas);
  badge.innerHTML="<span></span> Live scene";
 });
}
let width=0,height=0,faces=[];
let cameraYaw=.72,zoom=1;

// Orbit the scene with a drag. Use the buttons to change the camera distance.
const zoomIn=document.getElementById("zoomIn"),zoomOut=document.getElementById("zoomOut");
zoomIn.addEventListener("click",()=>{zoom=clamp(zoom*1.2,.6,2.5);});
zoomOut.addEventListener("click",()=>{zoom=clamp(zoom/1.2,.6,2.5);});
document.getElementById("resetCamera").addEventListener("click",()=>{cameraYaw=.72;zoom=1;});
let orbitPointer=null,orbitX=0;
canvas.addEventListener("pointerdown",e=>{orbitPointer=e.pointerId;orbitX=e.clientX;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener("pointermove",e=>{if(e.pointerId!==orbitPointer)return;cameraYaw+=(e.clientX-orbitX)*.009;orbitX=e.clientX;});
for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,()=>{orbitPointer=null;});

function rotateY(p,a){const c=Math.cos(a),s=Math.sin(a);return [p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c];}
let viewX=0,viewZ=0,viewScale=1,viewY=.65;
function camera(p){
  const q=rotateY([p[0]-viewX,p[1],p[2]-viewZ], -cameraYaw);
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
  if(!["arm","lights"].includes(choice.value)&&trail.length){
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
function shadow(cx,cz,rx,rz){
  const points=Array.from({length:32},(_,i)=>project([cx+Math.cos(i*Math.PI/16)*rx,.025,cz+Math.sin(i*Math.PI/16)*rz]));
  ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
  ctx.closePath();ctx.fillStyle="#07151b77";ctx.fill();
}
function draw(time){
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5);
  if(rect.width&&rect.height&&(width!==rect.width||height!==rect.height)){
    width=rect.width;height=rect.height;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx?.setTransform(dpr,0,0,dpr,0,0);
  }
  const dt=last?Math.min((time-last)/1000,.12):0;last=time;
  if(width&&height){
    const arm=choice.value==="arm",lights=choice.value==="lights";
    const values=bindings.map(readBinding);
    if(!paused){
      if(arm)joints=values.map((v,i)=>joints[i]+(v-joints[i])*Math.min(1,dt*8));
      else if(!lights){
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
      hudClock=0;canvas.dataset.worldX=x.toFixed(3);canvas.dataset.worldZ=z.toFixed(3);
      document.getElementById("worldPosition").textContent=arm
        ?"Base "+Math.round(joints[0])+"° · Shoulder "+Math.round(joints[1])+"° · Elbow "+Math.round(joints[2])+"° · Gripper "+Math.round(joints[3])+"°"
        :lights?"LED levels · "+values.map(v=>Math.round(v)).join(" / ")
        :"Position X "+x.toFixed(1)+" · Z "+z.toFixed(1)+" · Heading "+Math.round(((heading*180/Math.PI)%360+360)%360)+"°";
    }
    if(sceneRenderer){
      if(time-renderedAt<33){requestAnimationFrame(draw);return;}
      renderedAt=time;
      sceneRenderer.render({model:choice.value,x,z,heading,wheel,joints,values,follow:follow.checked,yaw:cameraYaw,zoom});
      requestAnimationFrame(draw);return;
    }
    viewX=arm||lights?0:follow.checked?x:0;
    viewZ=arm||lights?0:follow.checked?z:0;
    viewScale=zoom*(arm?Math.min(width/7,height/5.3):lights?Math.min(width/8,height/5):follow.checked?Math.min(width/7.5,height/4.8):Math.min(width/44,height/25));
    viewY=(arm||lights||follow.checked) ? .68 : .57;
    const bg=ctx.createLinearGradient(0,0,0,height);
    bg.addColorStop(0,"#294455");bg.addColorStop(.55,"#1b3440");bg.addColorStop(1,"#10212a");
    ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
    ground();faces=[];
    if(lights){
      shadow(0,0,2.4,1.35);
      box([0,.15,0],[3.8,.3,1.8],"#467383");
      values.forEach((v,i)=>{
        const color=["#ef6964","#50d6a1","#62a7f5"][i];
        box([(i-1)*1.1,.42,0],[.75,.24,.75],"#526a73");
        box([(i-1)*1.1,.85,0],[.58,.65,.58],v>20?color:"#35434b");
      });
    }else if(arm){
      shadow(0,0,1.1,.95);
      box([0,.16,0],[1.5,.3,1.5],"#467383");
      const base=(joints[0]-90)*Math.PI/90;
      box([0,.43,0],[.85,.3,.85],"#2aa99f",p=>rotateY(p,base));
      let origin=[0,.58,0],angle=(joints[1]-90)*Math.PI/180;
      for(let i=0;i<2;i++){
        const transform=armTransform(origin,base,angle+Math.PI/2);
        box([.85,0,0],[1.7,.25,.35],i?"#52c9b4":"#e0a650",transform);
        box([.85,.13,0],[1.25,.035,.18],i?"#8be0cc":"#ffd389",transform);
        box([0,0,0],[.38,.38,.44],"#547786",transform);
        origin=transform([1.7,0,0]);
        if(i===0)angle+=(joints[2]-90)*Math.PI/180;
      }
      const grip=armTransform(origin,base,angle+Math.PI/2),gap=.13+(joints[3]||0)/180*.3;
      box([.22,0,0],[.45,.16,.4],"#67919c",grip);
      for(const side of [-1,1])box([.55,0,side*gap],[.42,.12,.12],"#e4b568",grip);
    }else{
      drawScenery();shadow(x,z,1.3,1.4);
      const transform=p=>rotateY(p,heading).map((v,i)=>v+[x,0,z][i]);
      box([0,.48,0],[1.5,.28,2.1],"#2a9e9a",transform);
      box([0,.79,-.15],[1.02,.35,1.15],"#55c7b7",transform);
      box([0,1.02,.1],[.75,.16,.55],"#456c7c",transform);
      box([0,.78,.88],[1.05,.16,.14],"#f1cd82",transform);
      box([0,.79,-.97],[.95,.12,.12],"#c85e50",transform);
      if(choice.value==="rover"){
        box([0,1.2,-.3],[.35,.28,.35],"#dfae61",transform);
        box([0,1.38,-.3],[.5,.12,.4],"#7099a8",transform);
      }
      for(const side of [-1,1])for(const zz of choice.value==="rover"?[-.8,0,.8]:[-.72,.72])wheelModel(side*.82,zz,transform);
    }
    faces.sort((a,b)=>a.depth-b.depth);
    for(const f of faces){
      ctx.beginPath();f.points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
      ctx.closePath();ctx.fillStyle=f.color;ctx.fill();ctx.strokeStyle="#14252d88";ctx.stroke();
    }
    ctx.fillStyle="#c0e4dc";ctx.font="12px system-ui";ctx.fillText(paused?"Motion paused":"Live simulated outputs",14,23);
    if(!arm&&!lights&&!follow.checked)miniMap();
  }
  requestAnimationFrame(draw);
}
follow.closest("label").hidden=["arm","lights"].includes(choice.value);
bindings=resolveBindings();
requestAnimationFrame(draw);
})();


