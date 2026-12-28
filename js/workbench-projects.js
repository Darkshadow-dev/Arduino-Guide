(() => {
"use strict";
const params=new URLSearchParams(location.search);
if(window.WorkbenchPageType&&!params.get("gse1")){
 document.querySelector(".exampleStatus").textContent="Open this workspace from the editor after creating and simulating a project.";
 document.querySelector(".stage").hidden=true;
 document.querySelector(".stageFooter").hidden=true;
 document.querySelector(".diagnostics").hidden=true;
 document.querySelector(".sceneHint").hidden=true;
 document.querySelector(".examplePicker").hidden=true;
 document.querySelector(".workbenchHeader button").onclick=()=>{location.href=new URL("Arduino Code.html",location.href).href;};
 return;
}
let built=null;
try{if(params.has("cfg")&&window.IDEProjects)built=IDEProjects.normalize(JSON.parse(params.get("cfg")));}catch(_error){}
const mapped=(node,pin)=>built?IDEProjects.pin(built,node,pin):pin;
const board2=params.get("board2")==="esp32:esp32:esp32"?"esp32:esp32:esp32":"arduino:avr:uno";
const esp=board2.startsWith("esp32");
const espA=built?.espA===true||params.get("board1")==="esp32:esp32:esp32";
const frames={1:document.getElementById("boardOne"),2:document.getElementById("boardTwo")};
const outputs={1:{},2:{}};
const unwired=new Map();
const pwm=(node,pin)=>outputs[node]["pwm:"+mapped(node,pin)]??0;
const example=WorkbenchTemplates.get(params.get("example")||params.get("model"),esp);
const choice=document.getElementById("modelChoice");choice.value=example.model;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const world=window.WorkbenchWorld,game=new window.WorkbenchGame(example.id,choice.value);
const cargoMode=example.id==="arm-cargo",moving=["car","rover","train"].includes(choice.value),worldMode=moving||cargoMode;
const trafficMode=example.id==="traffic-world";
const armMission=document.getElementById("armMission");
if(armMission)armMission.hidden=!cargoMode;
document.body.classList.toggle("cargoWorld",cargoMode);
let handbrake=false;
const handbrakeButton=document.getElementById("handbrakeButton");
const targetSelect=document.getElementById("controlTarget");
document.getElementById("trafficControls").hidden=!trafficMode;
const trafficMap=document.getElementById("trafficMap");
trafficMap.hidden=!trafficMode;
if(matchMedia("(max-width:650px)").matches)trafficMap.open=false;
let mapBase=null;
function drawTrafficMap(){
 if(!trafficMode||!trafficMap.open)return;
 const canvas=document.getElementById("trafficMapCanvas"),ctx=canvas.getContext("2d"),size=canvas.width;
 const scale=size/(world.edge*2),coord=v=>(v+world.edge)*scale;
 if(!mapBase){
  mapBase=document.createElement("canvas");mapBase.width=mapBase.height=size;
  const c=mapBase.getContext("2d");c.fillStyle="#304e39";c.fillRect(0,0,size,size);
  function path(points,color,width,closed){
   c.beginPath();points.forEach((p,i)=>i?c.lineTo(coord(p.x),coord(p.z)):c.moveTo(coord(p.x),coord(p.z)));
   if(closed)c.closePath();c.strokeStyle=color;c.lineWidth=width*scale;c.lineJoin="round";c.stroke();
  }
  path(world.road,"#59636a",5.4,true);
  for(const p of world.streets)path(p,"#59636a",5.4,false);
  path(world.rail,"#d3b887",2.2,true);path(world.rail,"#695844",.8,true);
  c.fillStyle="#668b61";
  for(const p of world.obstacles)c.fillRect(coord(p.x)-.7,coord(p.z)-.7,1.4,1.4);
 }
 ctx.drawImage(mapBase,0,0);
 ctx.fillStyle=["#999","#f0584c","#f2b94b","#47d58c"][game.signal]||"#999";
 for(const p of world.signals){ctx.beginPath();ctx.arc(coord(p.x),coord(p.z),1.7,0,Math.PI*2);ctx.fill();}
 function marker(p,color,selected){
  ctx.beginPath();ctx.arc(coord(p.x),coord(p.z),selected?4.8:3.6,0,Math.PI*2);
  ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=selected?"#fff":"#17262a";ctx.lineWidth=1.4;ctx.stroke();
 }
 marker(game.aiCar,"#f3b45f",false);
 marker(game.autoTrain,"#74adf0",controlTarget==="train");
 marker({x,z},"#65e6c4",controlTarget==="car");
}
let controlTarget=["car","train"].includes(localStorage.getItem("workbench_control_target"))
 ?localStorage.getItem("workbench_control_target"):"car";
targetSelect.value=controlTarget;
targetSelect.addEventListener("change",()=>{
 controlTarget=targetSelect.value;localStorage.setItem("workbench_control_target",controlTarget);
 releaseControls();
 handbrakeButton.disabled=controlTarget!=="car";
 targetSelect.blur();
});
handbrakeButton.disabled=controlTarget!=="car";
const buttons=[0,0,0],sources=[new Set(),new Set(),new Set()];
const dialOnly=new Set(["car-cruise","rover-speed","arm-shoulder","arm-base","lights-fade","lights-sensor"]);
let dial=["car-cruise","rover-speed"].includes(example.id)?0:512;
const dialDefault=dial;
let joyX=0,joyY=0;
let sensorState={distance:400,light:0,rightLight:0,soil:512,temperature:512,humidity:55,hit:null};
const lastInputs={};
function sendInputs(node,force=false){
 const scale=(node===2?esp:espA)?4095/1023:1;
 const a=v=>Math.round(clamp(v,0,1023)*scale);
 const analog=node===2&&esp
  ?{34:a(dial),35:a(sensorState.light),36:a(example.id==="rover-light"?sensorState.rightLight:sensorState.soil),39:a(sensorState.temperature)}
  :{A0:a(dial),A3:a(sensorState.light),A4:a(example.id==="rover-light"?sensorState.rightLight:sensorState.soil),A5:a(sensorState.temperature)};
 if(node===1){
  const neutral=dialOnly.has(example.id)||(example.id==="car-speed"&&buttons[2]);
  // The world joystick is mounted with its X axis facing the viewer.
  analog.A1=a(neutral?512:512-joyX/25*511);
  analog.A2=a(neutral?512:512+joyY/25*511);
  if(trafficMode&&controlTarget!=="car"){
   analog.A1=a(512);
   if(controlTarget==="signal")analog.A2=a(512);
  }
  if(cargoMode){
   analog.A5=a(game.cargoRange(joints)/4*1023);
  }
 }
 const pins=node===2&&esp?[32,33,27]:[7,8,12];
 const digital=Object.fromEntries(pins.map((pin,i)=>[pin,buttons[i]]));
 if(node===1&&trafficMode)digital[9]=Number(handbrake&&controlTarget==="car");
 let wiredAnalog=analog,wiredDigital=digital;
 if(built&&node===1){
  const used=IDEProjects.roles(built.type,built.esp,built.espA).filter(r=>r.node===1);
  wiredAnalog={};wiredDigital={};
  for(const r of used){
   const source=String(r.source),dest=built.pins[r.key];
   if(Object.prototype.hasOwnProperty.call(analog,source))wiredAnalog[dest]=analog[source];
   if(Object.prototype.hasOwnProperty.call(digital,source))wiredDigital[dest]=digital[source];
  }
 }
 const message={type:"GSE_WORKBENCH_INPUTS",analog:wiredAnalog,digital:wiredDigital,distance:sensorState.distance,temperature:sensorState.temperature/1023*60-10,humidity:sensorState.humidity};
 const signature=JSON.stringify(message);
 if(force||lastInputs[node]!==signature){
  frames[node].contentWindow?.postMessage(message,location.origin);lastInputs[node]=signature;
 }
}
function sendAll(){sendInputs(1);sendInputs(2);}
const pad=document.getElementById("joystickPad");
function updateDial(){
 if(Math.abs(joyY)>2&&(dialOnly.has(example.id)||(example.id==="car-speed"&&buttons[2]))){
  dial=Math.round(clamp((25-joyY)/50*1023,0,1023));
 }
 document.getElementById("dialValue").textContent=dial;
}
function setJoystick(x,y){
 const len=Math.hypot(x,y),f=len>25?25/len:1;
 joyX=Math.round(x*f);joyY=Math.round(y*f);
 pad.querySelector(".stick").style.transform="translate(calc(-50% + "+(joyX*1.8)+"px),calc(-50% + "+(joyY*1.8)+"px))";
 updateDial();sendAll();
}
function point(e){const r=pad.getBoundingClientRect();setJoystick((e.clientX-r.left-r.width/2)*50/r.width,(e.clientY-r.top-r.height/2)*50/r.height);}
pad.addEventListener("pointerdown",e=>{pad.setPointerCapture(e.pointerId);point(e);});
pad.addEventListener("pointermove",e=>{if(pad.hasPointerCapture(e.pointerId))point(e);});
for(const event of ["pointerup","pointercancel","lostpointercapture"])pad.addEventListener(event,()=>setJoystick(0,0));
const keys=new Set(),keyMap={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
function keyboardStick(){setJoystick((Number(keys.has("right"))-Number(keys.has("left")))*25,(Number(keys.has("down"))-Number(keys.has("up")))*25);}
function setSource(i,source,active){
 if(active)sources[i].add(source);else sources[i].delete(source);
 const next=Number(sources[i].size>0);
 if(buttons[i]===next)return;
 buttons[i]=next;
 if(i===2&&next&&example.id==="car-speed")updateDial();
 if(i===2&&next&&dialOnly.has(example.id)){dial=dialDefault;document.getElementById("dialValue").textContent=dial;}
 document.querySelector('[data-control="'+(i+1)+'"]').setAttribute("aria-pressed",String(!!next));
 sendAll();
}
window.addEventListener("keydown",e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||(e.target instanceof Element&&e.target.closest("select,textarea,input")))return;
 const key=keyMap[e.key]||keyMap[e.key.toLowerCase()];
 if(key){e.preventDefault();keys.add(key);keyboardStick();}
 else if(/^[123]$/.test(e.key)){e.preventDefault();setSource(Number(e.key)-1,"key",true);}
});
window.addEventListener("keyup",e=>{
 const key=keyMap[e.key]||keyMap[e.key.toLowerCase()];
 if(key&&keys.delete(key))keyboardStick();
 if(/^[123]$/.test(e.key))setSource(Number(e.key)-1,"key",false);
});
for(const b of document.querySelectorAll("[data-control]")){
 const i=Number(b.dataset.control)-1;
 b.setAttribute("aria-pressed","false");
 b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);setSource(i,e.pointerId,true);});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(event,e=>setSource(i,e.pointerId,false));
 b.addEventListener("keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();setSource(i,"focus",true);}});
 b.addEventListener("keyup",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();setSource(i,"focus",false);}});
 b.addEventListener("blur",()=>setSource(i,"focus",false));
}
function releaseControls(){
 setHandbrake(false);
 keys.clear();sources.forEach(s=>s.clear());buttons.fill(0);
 document.querySelectorAll("[data-control]").forEach(b=>b.setAttribute("aria-pressed","false"));setJoystick(0,0);
}
function setHandbrake(on){
 handbrake=on;handbrakeButton.setAttribute("aria-pressed",String(on));sendAll();
}
handbrakeButton.addEventListener("pointerdown",e=>{
 e.preventDefault();handbrakeButton.setPointerCapture(e.pointerId);setHandbrake(true);
});
for(const event of ["pointerup","pointercancel","lostpointercapture"])handbrakeButton.addEventListener(event,()=>setHandbrake(false));
handbrakeButton.addEventListener("keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();setHandbrake(true);}});
handbrakeButton.addEventListener("keyup",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();setHandbrake(false);}});
handbrakeButton.addEventListener("blur",()=>setHandbrake(false));
window.addEventListener("keydown",e=>{
 if(trafficMode&&controlTarget==="car"&&e.code==="Space"&&!(e.target instanceof Element&&e.target.closest("input,select,textarea,button"))){
  e.preventDefault();if(!handbrake)setHandbrake(true);
 }
});
window.addEventListener("keyup",e=>{if(e.code==="Space"&&handbrake)setHandbrake(false);});
window.addEventListener("blur",releaseControls);
document.addEventListener("visibilitychange",()=>{if(document.hidden)releaseControls();});
const overlay=document.getElementById("controlsOverlay");
if(matchMedia("(max-width:650px)").matches)overlay.open=false;
const hint=document.getElementById("controlHint");
const projectHints={
 "rover-distance":"The rover turns when the distance beam detects a nearby obstacle.",
 "rover-light":"The rover follows the glowing beacon using its two light sensors.",
 "rover-soil":"The rover changes speed as it crosses the soil color map.",
 "rover-temperature":"The rover curves away from hot areas on the color map.",
 "rover-climate":"The DHT sensor changes speed and steering with humidity and heat.",
 "car-buttons":"Hold 1 to drive forward or 2 to reverse.",
 "arm-buttons":"Hold 1 to raise the shoulder or 2 to lower it.",
 "arm-gripper":"Hold 1 or 2 to move the gripper.",
 "lights-buttons":"Buttons 1, 2 and 3 control the three lights.",
 "lights-sensor":"Move the dial to send an analog reading from Board A to the two LEDs on Board B.",
 "car-game":"1 boosts, 2 brakes and drifts, 3 toggles headlights. Follow the green gates.",
 "train-rail":"Use the stick to drive. 1 boosts, 2 brakes and 3 toggles the train lights.",
 "traffic-world":"1 boosts, 2 brakes and 3 toggles lights. Traffic signals run automatically. Use the stick to drive.",
 "arm-cargo":"Move the stick to turn the base and shoulder. Hold 3 to move the elbow and wrist. 1 opens, 2 closes."
};
hint.textContent=projectHints[example.id]||(example.id==="car-speed"?"Hold 3 and move the stick up or down to set the dial."
 :dialOnly.has(example.id)?"Move the stick up or down to set the dial. Button 3 resets it."
 :example.id==="arm-stick"?"Stick moves the arm. 1 and 2 move the gripper. 3 centers the base."
 :example.id==="car-boost"?"Hold 3 for extra speed."
 :"Arrow keys move the stick. Keys 1, 2 and 3 press the buttons.");
document.querySelector(".overlayDial").hidden=!(dialOnly.has(example.id)||example.id==="car-speed");
for(const node of [1,2]){
 const name=(node===2?esp:espA)?"ESP32":"Arduino Uno";
 document.getElementById(node===1?"boardOneTitle":"boardTwoTitle").textContent=name+" · "+(node===1?"A":"B");
 const frame=frames[node];
 frame.addEventListener("load",()=>sendInputs(node,true));
 const url=new URL("Arduino Uno.html",location.href);
 for(const [k,v] of Object.entries({gse:params.get("gse"+node)||"",board:node===1?(espA?"esp32:esp32:esp32":"arduino:avr:uno"):board2,node,embed:"1",simVersion:"1.5.37"}))url.searchParams.set(k,v);
 frame.src=url.href;
}
if(example.id==="lights-fade"){
 const led=document.querySelector('[data-led="1:13"]');led.dataset.led="1:5";led.title="PWM D5";
}
if(esp)document.querySelectorAll('[data-led^="2:"]').forEach((led,i)=>{const pin=[2,22,23][i];led.dataset.led="2:"+pin;led.title="GPIO "+pin;});
document.querySelectorAll("[data-led]").forEach((led,i)=>{led.style.setProperty("--led",["#63e6b7","#ffbd68","#72aaff"][i%3]);});
if(trafficMode){
 const leds=[...document.querySelectorAll("#boardALeds i")];
 [10,11,13].forEach((pin,i)=>{
  pin=mapped(1,pin);
  leds[i].dataset.led="1:"+pin;
  leds[i].title=["Boost","Brake","Lights"][i]+" · D"+pin;
  leds[i].style.setProperty("--led",["#f3b45f","#f0584c","#47d58c"][i]);
 });
 document.querySelector("#boardALeds span").textContent="Drive outputs";
}
const bridge=document.getElementById("serialBridgeToggle"),bridgeStatus=document.getElementById("bridgeStatus");
bridge.addEventListener("change",()=>{bridgeStatus.textContent=bridge.checked?"Virtual serial bridge ready.":"Virtual serial bridge paused.";});
window.addEventListener("message",event=>{
 if(event.origin!==location.origin)return;
 const d=event.data;if(!d||!frames[d.node]||event.source!==frames[d.node].contentWindow)return;
 if(d.type==="GSE_WORKBENCH_OUTPUT"&&Number.isFinite(d.pin)&&Number.isFinite(d.value)){
  outputs[d.node][d.kind+":"+d.pin]=d.value;
  if(built){
   const warning=IDEProjects.outputWarning(built,Number(d.node),d.pin);
   if(warning)unwired.set(d.node+":"+d.pin,warning);
   const notice=document.getElementById("wireWarning");
   if(notice&&unwired.size){notice.hidden=false;notice.textContent=[...unwired.values()].slice(-4).join(" ");}
  }
  if(d.kind==="pwm")document.querySelectorAll('[data-led="'+d.node+':'+d.pin+'"]').forEach(led=>led.classList.toggle("active",d.value>0));
 }else if(d.type==="GSE_WORKBENCH_STATUS"){
  const s=document.getElementById("status"+d.node);s.textContent=d.text;s.className="boardStatus "+(d.level||"");s.title=d.text;
  if(d.level==="ready"&&/running/i.test(d.text))sendInputs(Number(d.node),true);
 }else if(d.type==="GSE_WORKBENCH_LOG"){
  const c=document.getElementById("console"+d.node);c.textContent=(c.textContent+d.text).slice(-12000);
 }else if(d.type==="GSE_SOFTSERIAL_TX"&&bridge.checked){
  const other=Number(d.node)===1?2:1;
  frames[other].contentWindow.postMessage({type:"GSE_SOFTSERIAL_RX",text:d.text},location.origin);
 }
});
const picker=document.getElementById("exampleChoice"),exampleStatus=document.getElementById("exampleStatus");
const pickerCatalog=window.WorkbenchPageType==="arm"?WorkbenchTemplates.catalog.filter(e=>e.model==="arm"):
 window.WorkbenchPageType==="car"||trafficMode?WorkbenchTemplates.catalog.filter(e=>["car","rover","train"].includes(e.model)):WorkbenchTemplates.catalog;
for(const group of [...new Set(pickerCatalog.map(e=>e.group))]){
 const opt=document.createElement("optgroup");opt.label=group;
 for(const item of pickerCatalog.filter(e=>e.group===group)){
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
  const api=GSEConfig.apiBase;
 button.disabled=true;exampleStatus.textContent="Preparing both sketches…";
 try{
  const tokens=await Promise.all(template.sketches.map(async(code,i)=>{
   const response=await fetch(api+"/create",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code,name:template.id+"-board-"+(i+1),board:i===0?"arduino:avr:uno":board2})});
   const data=await response.json();if(!response.ok||!data.success||!data.token)throw new Error(data.error||data.output||"Could not create simulation.");
   return data.token;
  }));
  const url=new URL(location.href);
  // Catalog sketches use the default Uno connections on board A.
  url.searchParams.delete("cfg");url.searchParams.set("board1","arduino:avr:uno");
  url.searchParams.set("gse1",tokens[0]);url.searchParams.set("gse2",tokens[1]);url.searchParams.set("model",template.model);url.searchParams.set("example",template.id);
  location.replace(url.href);
 }catch(error){exampleStatus.textContent="Could not load example: "+error.message;button.disabled=false;}
});
const configs={
 car:[["pwm",1,5,4],["pwm",2,esp?25:6,esp?26:4]],
 rover:[["pwm",1,5,4],["pwm",2,esp?25:6,esp?26:4]],
 train:[["pwm",1,5,4],["pwm",2,esp?25:6,esp?26:4]],
 arm:[["servo",1,9],["servo",2,esp?18:10],["servo",2,esp?19:11],["servo",2,esp?21:12],...(cargoMode?[["servo",2,esp?22:13]]:[])],
 lights:[["pwm",1,example.id==="lights-fade"?5:13],["pwm",2,esp?22:12],["pwm",2,esp?23:11]]
};
let bindings=[];
function resolveBindings(){return ["lights-fade","lights-sensor"].includes(choice.value)?(esp?[["pwm",2,22],["pwm",2,23]]:[["pwm",2,10],["pwm",2,11]]):configs[choice.value];}
function readBinding([kind,node,pin,dir]){
 const v=outputs[node];
 const actual=mapped(node,pin);
 if(kind==="servo")return v[kind+":"+actual]??(cargoMode&&node===2&&pin===(esp?21:12)?40:90);
 const speed=v[kind+":"+actual]??0;
 return dir!==undefined&&(v["pwm:"+mapped(node,dir)]??0)>0?-speed:speed;
}
let renderedAt=0,paused=false,last=0,cycle=45;
let x=game.x,z=game.z,heading=game.heading,wheel=0;
let joints=[90,90,90,cargoMode?40:90,90],trail=[];
const mode=document.getElementById("cameraMode");
const follow={get checked(){return mode.value==="follow";},closest(){return {hidden:false};}};
let cameraYaw=.72,zoom=1,freeCamera=null;
const freeKeys=new Set();
function focusPoint(){
 const p=viewPosition();
 return moving?[p.x,world.height(p.x,p.z)+.65,p.z]:[0,choice.value==="arm"?1.9:.5,0];
}
function viewPosition(){
 if(trafficMode&&controlTarget==="train")return game.autoTrain;
 if(trafficMode&&controlTarget==="signal")return {x:3.4,z:-3.4,heading:0};
 return {x,z,heading};
}
function initFree(){
 const t=focusPoint(),yaw=moving?viewPosition().heading+Math.PI+(cameraYaw-.72):cameraYaw;
 const d=(moving?4.8:6.2)/zoom,pitch=moving ? .40 : .55;
 freeCamera={x:t[0]+Math.sin(yaw)*d,y:t[1]+d*pitch,z:t[2]+Math.cos(yaw)*d,yaw:yaw+Math.PI,pitch:-Math.atan(pitch)};
}
mode.addEventListener("change",()=>{if(!follow.checked)initFree();freeKeys.clear();});
function freeView(){
 if(!freeCamera)initFree();
 const c=freeCamera,cp=Math.cos(c.pitch);
 return {eye:[c.x,c.y,c.z],target:[c.x+Math.sin(c.yaw)*cp,c.y+Math.sin(c.pitch),c.z+Math.cos(c.yaw)*cp]};
}
function moveFree(dt){
 if(follow.checked||!freeCamera)return;
 const c=freeCamera,s=(freeKeys.has("shift")?28:12)*dt;
 const f=Number(freeKeys.has("i"))-Number(freeKeys.has("k")),r=Number(freeKeys.has("l"))-Number(freeKeys.has("j"));
 c.x=clamp(c.x+(Math.sin(c.yaw)*f+Math.cos(c.yaw)*r)*s,-world.edge,world.edge);
 c.z=clamp(c.z+(Math.cos(c.yaw)*f-Math.sin(c.yaw)*r)*s,-world.edge,world.edge);
 c.y=clamp(c.y+(Number(freeKeys.has("u"))-Number(freeKeys.has("o")))*s,world.height(c.x,c.z)+.7,65);
}
window.addEventListener("keydown",e=>{
 if(follow.checked||e.target instanceof Element&&e.target.closest("input,select,textarea"))return;
 const k=e.key.toLowerCase();if(["i","j","k","l","u","o","shift"].includes(k)){freeKeys.add(k);e.preventDefault();}
});
window.addEventListener("keyup",e=>freeKeys.delete(e.key.toLowerCase()));
window.addEventListener("blur",()=>freeKeys.clear());
document.getElementById("pauseStage").addEventListener("click",e=>{paused=!paused;e.target.textContent=paused?"Resume world":"Pause world";});
function reset(){
 game.reset();x=game.x;z=game.z;heading=game.heading;wheel=0;
 joints=[90,90,90,cargoMode?40:90,90];trail=[];
 if(!follow.checked)initFree();
}
document.getElementById("resetStage").addEventListener("click",reset);
let canvas=document.getElementById("projectCanvas");
let sceneRenderer=window.WorkbenchScene?.create(canvas)||null;
if(!sceneRenderer){const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;}
const ctx=sceneRenderer?null:canvas.getContext("2d");
if(!sceneRenderer){const badge=document.querySelector(".stageBadge");badge.title="2D map view";badge.classList.add("mapFallback");}
if(sceneRenderer){
 const badge=document.querySelector(".stageBadge");
 canvas.addEventListener("webglcontextlost",event=>{event.preventDefault();badge.title="3D view paused";badge.classList.add("mapFallback");});
 canvas.addEventListener("webglcontextrestored",()=>{sceneRenderer=window.WorkbenchScene.create(canvas);badge.title="Live scene";badge.classList.remove("mapFallback");});
}
let width=0,height=0,faces=[],pixelRatio=0,renderScale=1,qualityTime=0,qualityFrames=0;
function dolly(amount){
 if(follow.checked){zoom=clamp(zoom*amount,.6,2.5);return;}
 if(!freeCamera)initFree();
 const c=freeCamera,d=(amount-1)*8;
 c.x=clamp(c.x+Math.sin(c.yaw)*d,-world.edge,world.edge);c.z=clamp(c.z+Math.cos(c.yaw)*d,-world.edge,world.edge);
}
document.getElementById("zoomIn").addEventListener("click",()=>dolly(1.2));
document.getElementById("zoomOut").addEventListener("click",()=>dolly(1/1.2));
document.getElementById("resetCamera").addEventListener("click",()=>{cameraYaw=.72;zoom=1;if(!follow.checked)initFree();});
let orbitPointer=null,orbitX=0,orbitY=0;
canvas.addEventListener("pointerdown",e=>{orbitPointer=e.pointerId;orbitX=e.clientX;orbitY=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener("pointermove",e=>{
 if(e.pointerId!==orbitPointer)return;
 const dx=e.clientX-orbitX,dy=e.clientY-orbitY;orbitX=e.clientX;orbitY=e.clientY;
 if(follow.checked)cameraYaw+=dx*.009;
 else{if(!freeCamera)initFree();freeCamera.yaw-=dx*.007;freeCamera.pitch=clamp(freeCamera.pitch-dy*.007,-1.5,1.5);}
});
for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,()=>{orbitPointer=null;});
canvas.addEventListener("wheel",e=>{e.preventDefault();dolly(e.deltaY<0?1.12:1/1.12);},{passive:false});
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
// World sensors use the same obstacle positions and coordinates as the scene.
document.querySelector(".sensorHUD").hidden=!worldMode;
document.querySelector(".sensorHUD").classList.toggle("cargoSensors",cargoMode);
document.getElementById("cargoReadout").hidden=!cargoMode;
document.getElementById("rightLightRow").hidden=example.id!=="rover-light";
const legend=document.getElementById("fieldLegend");
const field=example.id==="rover-soil"?"soil":["rover-temperature","rover-climate"].includes(example.id)?"temperature":null;
legend.hidden=!field;
if(field){
 legend.classList.add(field);
 document.getElementById("fieldLow").textContent=field==="soil"?"Dry":"Cool";
 document.getElementById("fieldHigh").textContent=field==="soil"?"Wet":"Hot";
}
const beacon={x:7,z:9};
function soilField(px,pz){return clamp(Math.round(512+440*Math.sin(.38*px+.22*pz)*Math.cos(.27*pz)),0,1023);}
function temperatureField(px,pz){return clamp(Math.round(550+310*Math.sin(.24*px-.19*pz)+100*Math.cos(.31*pz)),0,1023);}
function lightField(px,pz){const d2=(px-beacon.x)**2+(pz-beacon.z)**2;return Math.round(1023/(1+.09*d2));}
function distanceRay(){
 const dx=Math.sin(heading),dz=Math.cos(heading),ox=x+dx*1.06,oz=z+dz*1.06;
 let range=16;
 if(dx>1e-6)range=Math.min(range,(13.8-ox)/dx);
 if(dx< -1e-6)range=Math.min(range,(-13.8-ox)/dx);
 if(dz>1e-6)range=Math.min(range,(13.8-oz)/dz);
 if(dz< -1e-6)range=Math.min(range,(-13.8-oz)/dz);
 for(const [sx,sz,type] of [...scenery,[beacon.x,beacon.z,"beacon"]]){
  const rx=ox-sx,rz=oz-sz,r=type==="tree" ? .7 : type==="beacon" ? .48 : .8;
  const b=rx*dx+rz*dz,c=rx*rx+rz*rz-r*r,disc=b*b-c;
  if(c<0)range=0;
  else if(disc>=0){const t=-b-Math.sqrt(disc);if(t>=0)range=Math.min(range,t);}
 }
 range=clamp(range,0,16);
 return {distance:Math.max(2,Math.round(range*25)),hit:{from:[ox,oz],to:[ox+dx*range,oz+dz*range]}};
}
function updateSensors(){
 const position=viewPosition();
 const px=moving?position.x:0,pz=moving?position.z:0,h=moving?position.heading:0;
 const fx=Math.sin(h),fz=Math.cos(h),rx=Math.cos(h),rz=-Math.sin(h);
 const ray=moving?game.distanceRay(trafficMode&&controlTarget!=="car"?position:game):{distance:400,hit:null};
 const lx=px+fx*.85-rx*.42,lz=pz+fz*.85-rz*.42;
 const rpx=px+fx*.85+rx*.42,rpz=pz+fz*.85+rz*.42;
 sensorState={...ray,light:lightField(lx,lz),rightLight:lightField(rpx,rpz),
  soil:soilField(px,pz),temperature:temperatureField(px,pz),humidity:Math.round(55+28*Math.sin(.21*px+.17*pz))};
 sendAll();
 document.getElementById("sensorDistance").textContent=moving?sensorState.distance+" cm":"—";
 document.getElementById("sensorLight").textContent=Math.round(sensorState.light/1023*100)+"%";
 document.getElementById("sensorRightLight").textContent=Math.round(sensorState.rightLight/1023*100)+"%";
 document.getElementById("sensorSoil").textContent=Math.round(sensorState.soil/1023*100)+"%";
 document.getElementById("sensorTemperature").textContent=(sensorState.temperature/1023*60-10).toFixed(1)+" °C";
 document.getElementById("sensorHumidity").textContent=sensorState.humidity+"%";
 if(cargoMode)document.getElementById("cargoRange").textContent=Math.round(game.cargoRange(joints)*100)+" cm";
}
let trailClock=0,hudClock=0,sensorClock=1;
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
// A playable top-down map remains available when WebGL cannot initialize.
function drawWorldMap(){
 const focus=viewPosition();
 const center=!follow.checked&&freeCamera?[freeCamera.x,freeCamera.z]:moving?[focus.x,focus.z]:[0,0];
 const scale=zoom*Math.min(width/(moving&&follow.checked?20:world.edge*2.2),height/(moving&&follow.checked?15:world.edge*1.8));
 const screen=(px,pz)=>[width/2+(px-center[0])*scale,height/2+(pz-center[1])*scale];
 const phase=cycle/180*2*Math.PI,day=clamp((Math.sin(phase)+.12)/.4,0,1);
 ctx.fillStyle="#172b32";ctx.fillRect(0,0,width,height);
 for(let px=-world.edge;px<world.edge;px+=3)for(let pz=-world.edge;pz<world.edge;pz+=3){
  const [sx,sy]=screen(px,pz);if(sx>width||sy>height||sx+scale*3<0||sy+scale*3<0)continue;
  const h=world.height(px,pz),v=Math.round(75+h*12);
  ctx.fillStyle="rgb("+v+","+(v+42)+","+(v+15)+")";ctx.fillRect(sx,sy,scale*3+1,scale*3+1);
 }
 function path(points,color,line,closed=true){
  ctx.beginPath();points.forEach((p,i)=>{const [a,b]=screen(p.x,p.z);i?ctx.lineTo(a,b):ctx.moveTo(a,b);});
  if(closed)ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,line*scale);ctx.lineJoin="round";ctx.stroke();
 }
 path(world.road,"#424c52",5.4);path(world.road,"#c9b878",.08);
 if(trafficMode)for(const street of world.streets)path(street,"#424c52",5.4,false);
 path(world.rail,"#70675b",2.65);path(world.rail,"#a9b7bc",1.55);path(world.rail,"#534536",1.28);
 for(const o of world.obstacles){
  const [a,b]=screen(o.x,o.z);ctx.fillStyle=o.type==="tree"?"#3e8251":"#b5824b";
  ctx.beginPath();ctx.arc(a,b,Math.max(2,o.radius*scale),0,Math.PI*2);ctx.fill();
 }
 const [bx,bz]=screen(world.beacon.x,world.beacon.z);ctx.fillStyle="#ffd37a";ctx.beginPath();ctx.arc(bx,bz,4,0,Math.PI*2);ctx.fill();
 if(moving){
  const count=choice.value==="train"?3:1;
  for(let i=0;i<count;i++){
   const p=count>1?world.railAt(game.railDistance-i*4.25):{x,z,heading};
   const [a,b]=screen(p.x,p.z);ctx.save();ctx.translate(a,b);ctx.rotate(-p.heading);
   ctx.fillStyle="#45bba9";ctx.fillRect(-.75*scale,-1.05*scale,1.5*scale,(count>1?3.4:2.1)*scale);
   ctx.fillStyle="#ffe2a0";ctx.fillRect(-.48*scale,.84*scale,.96*scale,.15*scale);ctx.restore();
  }
 }
 if(trafficMode){
  for(const s of world.signals){
   const [a,b]=screen(s.x+3.4,s.z-3.4);
   ctx.fillStyle=["#999","#f0584c","#f2b94b","#47d58c"][game.signal];ctx.beginPath();ctx.arc(a,b,Math.max(2,scale*.3),0,Math.PI*2);ctx.fill();
  }
  for(const p of [game.aiCar,game.autoTrain]){
   const [a,b]=screen(p.x,p.z);ctx.save();ctx.translate(a,b);ctx.rotate(-p.heading);
   ctx.fillStyle=p===game.aiCar?"#edac59":"#74a9db";ctx.fillRect(-.75*scale,-1.2*scale,1.5*scale,2.4*scale);ctx.restore();
  }
 }
 if(cargoMode){
  const [a,b]=screen(world.drop.x,world.drop.z);ctx.strokeStyle="#75e2b9";ctx.beginPath();ctx.arc(a,b,world.drop.radius*scale,0,Math.PI*2);ctx.stroke();
  for(const c of game.cargo){const [u,v]=screen(c.x,c.z);ctx.fillStyle=c.delivered?"#58c899":"#d49b55";ctx.fillRect(u-.3*scale,v-.3*scale,.6*scale,.6*scale);}
  const tip=world.armTip(joints),[a1,b1]=screen(0,0),[a2,b2]=screen(tip.x,tip.z);
  ctx.strokeStyle="#eab361";ctx.lineWidth=.28*scale;ctx.beginPath();ctx.moveTo(a1,b1);ctx.lineTo(a2,b2);ctx.stroke();
 }
 if(day<1){ctx.fillStyle="rgba(8,15,42,"+((1-day)*.48)+")";ctx.fillRect(0,0,width,height);}
}
function draw(time){
  const rawDt=last?Math.max(0,(time-last)/1000):0,dt=Math.min(rawDt,.12);last=time;
  if(rawDt>0&&rawDt<1){
   qualityTime+=rawDt;qualityFrames++;
   if(qualityTime>=1){
    const fps=qualityFrames/qualityTime;
    if(fps<24)renderScale=Math.max(.65,renderScale-.1);
    else if(fps>48)renderScale=Math.min(1,renderScale+.05);
    qualityTime=0;qualityFrames=0;
   }
  }
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5)*renderScale;
  if(rect.width&&rect.height&&(width!==rect.width||height!==rect.height||pixelRatio!==dpr)){
    width=rect.width;height=rect.height;pixelRatio=dpr;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx?.setTransform(dpr,0,0,dpr,0,0);
  }
  if(width&&height){
    const arm=choice.value==="arm",lights=choice.value==="lights";
    const values=bindings.map(readBinding);
    moveFree(dt);
    if(!paused){
      cycle=(cycle+Math.min(rawDt,1))%180;
      if(arm){
       joints=values.map((v,i)=>joints[i]+(v-joints[i])*Math.min(1,dt*18));
       if(cargoMode)game.stepCargo(dt,joints);
      }else if(moving){
       const flags=trafficMode?{boost:pwm(1,10)>0,brake:pwm(1,11)>0||pwm(1,6)>0,handbrake:pwm(1,6)>0,lights:pwm(1,13)>0}
        :{boost:outputs[1]["pwm:10"]>0,brake:outputs[1]["pwm:11"]>0,lights:outputs[1]["pwm:13"]>0};
       const steps=Math.max(1,Math.ceil(dt/.02));
       const signal=outputs[1]["pwm:10"]>0?1:outputs[1]["pwm:11"]>0?2:outputs[1]["pwm:13"]>0?3:0;
       for(let i=0;i<steps;i++){
        if(trafficMode)game.stepTraffic(dt/steps,signal,controlTarget==="train"?values[0]/255*12:null,
         controlTarget==="train"?flags:null);
        const drive=!trafficMode||controlTarget==="car";
        if(drive)game.stepVehicle(dt/steps,values[0],values[1],flags);
        else{game.vx=game.vz=game.speed=game.slip=0;}
       }
       x=game.x;z=game.z;heading=game.heading;wheel=game.wheel;
      }
    }
    sensorClock+=dt;if(sensorClock>=.15){sensorClock=0;updateSensors();}
    hudClock+=dt;
    if(hudClock>.2){
      hudClock=0;canvas.dataset.worldX=x.toFixed(3);canvas.dataset.worldZ=z.toFixed(3);
      drawTrafficMap();
      const phase=cycle/180*2*Math.PI,sun=Math.sin(phase),daylight=clamp((sun+.12)/.4,0,1);
      const minutes=Math.floor(((cycle/180*24+6)%24)*60),hh=String(Math.floor(minutes/60)).padStart(2,"0"),mm=String(minutes%60).padStart(2,"0");
      document.getElementById("worldClock").textContent=(daylight>.7?"Day":daylight>.1?"Dusk":"Night")+" · "+hh+":"+mm;
      const mix=(a,b)=>"#"+a.map((v,i)=>Math.round(v+(b[i]-v)*daylight).toString(16).padStart(2,"0")).join("");
      document.querySelector(".stage").style.background="linear-gradient(180deg,"+mix([10,18,40],[58,94,119])+" 0%,"+mix([31,38,65],[145,174,184])+" 55%,"+mix([13,21,32],[55,81,86])+" 100%)";
      const status=document.getElementById("gameStatus");
      status.hidden=!["traffic-world","car-game","train-rail","arm-cargo"].includes(example.id);
      if(trafficMode){
       const name=["Automatic","Red","Yellow","Green"][game.signal];
       document.getElementById("signalState").textContent="Automatic signals · "+name;
      }
      if(!status.hidden)status.textContent=trafficMode?"Car "+Math.abs(game.speed*3.6).toFixed(1)+" km/h · Train "+Math.abs(game.autoTrain.speed*3.6).toFixed(1)+" km/h · "+(game.brake?"Braking":game.boost?"Boost":"Drive")+" · Lights "+(game.lights?"on":"off")
       :cargoMode?"Cargo "+game.delivered+" / 3 · "+(game.held>=0?"Holding box":"Gripper empty")
       :Math.abs(game.speed*3.6).toFixed(1)+" km/h · "+(game.brake?"Braking":game.boost?"Boost":"Coasting / drive")+" · Lights "+(game.lights?"on":"off")+(example.id==="car-game"?" · Drift "+Math.abs(game.slip).toFixed(0)+"° · Gate "+game.nextCheckpoint+" · Laps "+game.laps:"");
      if(cargoMode&&armMission){
       const target=game.cargo.findIndex(c=>!c.delivered),tip=world.armTip(joints);
       const goal=game.held>=0?world.drop:game.cargo[target];
       document.getElementById("armObjective").textContent=game.delivered===game.cargo.length?"Challenge complete · reset to replay":game.held>=0?"Move the box to the green zone; press 1 to release":"Reach the highlighted box; press 2 to grab";
       document.getElementById("armDistance").textContent=goal?"Distance to target · "+Math.hypot(tip.x-goal.x,tip.y-(goal.y??world.height(goal.x,goal.z)+.305),tip.z-goal.z).toFixed(1)+" m":"3 / 3 delivered";
      }
      document.getElementById("worldPosition").textContent=arm
        ?"Base "+Math.round(joints[0])+"° · Shoulder "+Math.round(joints[1])+"° · Elbow "+Math.round(joints[2])+"° · Gripper "+Math.round(joints[3])+"°"+(cargoMode?" · Wrist "+Math.round(joints[4])+"°":"")
        :lights?"LED levels · "+values.map(v=>Math.round(v)).join(" / ")
        :"Position X "+x.toFixed(1)+" · Z "+z.toFixed(1)+" · Heading "+Math.round(((heading*180/Math.PI)%360+360)%360)+"°";
    }
    if(!sceneRenderer&&worldMode){drawWorldMap();requestAnimationFrame(draw);return;}
    if(sceneRenderer){
      const armIdle=cargoMode&&joints.every((v,i)=>Math.abs(v-values[i])<.2);
      if(time-renderedAt<(armIdle?100:arm?16:33)){requestAnimationFrame(draw);return;}
      renderedAt=time;
      const phase=cycle/180*2*Math.PI,sun=Math.sin(phase),daylight=clamp((sun+.12)/.4,0,1);
      const focus=viewPosition();
      sceneRenderer.render({model:choice.value,x,z,heading,wheel,joints,values,follow:follow.checked,
       yaw:moving?focus.heading+Math.PI+(cameraYaw-.72):cameraYaw,zoom,sensor:sensorState,exampleId:example.id,
       worldMode,beacon:world.beacon,beaconPosition:world.beacon,cargo:game.cargo,cargoTarget:game.held<0?game.cargo.findIndex(c=>!c.delivered):-1,railDistance:game.railDistance,
       aiCar:game.aiCar,autoTrain:game.autoTrain,signal:game.signal,viewTarget:focus,controlTarget,
       cameraFocus:follow.checked?[focus.x,focus.z]:[freeCamera.x,freeCamera.z],
       nextCheckpoint:game.nextCheckpoint,lights:game.lights,camera:follow.checked?null:freeView(),
       daylight,sunDir:[Math.cos(phase)*.85,Math.max(.15,sun),.42]});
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

bindings=resolveBindings();
requestAnimationFrame(draw);
})();




