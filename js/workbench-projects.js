(() => {
"use strict";
const params = new URLSearchParams(location.search);
const board2 = params.get("board2") === "esp32:esp32:esp32" ? "esp32:esp32:esp32" : "arduino:avr:uno";
const frames = {};
const outputs = {1:{},2:{}};
for (const [id,key,node,board] of [["boardOne","gse1",1,"arduino:avr:uno"],["boardTwo","gse2",2,board2]]) {
  const frame = document.getElementById(id);
  frames[node] = frame;
  const name = board.startsWith("esp32") ? "ESP32" : "Arduino Uno";
  document.getElementById(node === 1 ? "boardOneTitle" : "boardTwoTitle").textContent = name + " · " + (node === 1 ? "A" : "B");
  frame.title = name + " simulator";
  const url = new URL("Arduino Uno.html", location.href);
  for (const [k,v] of Object.entries({gse:params.get(key)||"",board,node,embed:"1",simVersion:"1.5.23"})) url.searchParams.set(k,v);
  frame.src = url.href;
}
const bridge = document.getElementById("serialBridgeToggle");
const bridgeStatus = document.getElementById("bridgeStatus");
window.addEventListener("message", event => {
  if (event.origin !== location.origin) return;
  const data = event.data;
  if (!data || !frames[data.node] || event.source !== frames[data.node].contentWindow) return;
  if (data.type === "GSE_WORKBENCH_OUTPUT" && Number.isFinite(data.pin) && Number.isFinite(data.value)) {
    outputs[data.node][data.kind + ":" + data.pin] = data.value;
  } else if (data.type === "GSE_SOFTSERIAL_TX" && bridge.checked) {
    const other = data.node == 1 ? 2 : 1;
    frames[other].contentWindow.postMessage({type:"GSE_SOFTSERIAL_RX",text:data.text}, location.origin);
    bridgeStatus.textContent = "Virtual serial sent to board " + other + ".";
  }
});
bridge.addEventListener("change", () => {
  bridgeStatus.textContent = bridge.checked ? "Bridge ready. Physical wiring and baud rates are not checked." : "Virtual serial bridge paused.";
});
const choice = document.getElementById("modelChoice");
const modelNames = ["car","rover","arm"];
choice.value = modelNames.includes(params.get("model")) ? params.get("model") : "car";
const test = document.getElementById("testMode");
const mapping = document.getElementById("outputMappings");
const configs = {
  car:[["Left motor",1,5],["Right motor",2,6]],
  rover:[["Left motor",1,5],["Right motor",2,6]],
  arm:[["Base joint",1,9],["Shoulder",2,10],["Elbow",2,11],["Gripper",2,12]]
};
let bindings = [];
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
function selectOption(text,value){const o=document.createElement("option");o.textContent=text;o.value=value;return o;}
function buildMappings() {
  bindings = configs[choice.value].map(([name,node,pin]) => ({name,node,pin,direction:-1,manual:choice.value==="arm"?90:0}));
  mapping.replaceChildren();
  bindings.forEach(binding => {
    const row = document.createElement("div"); row.className = "outputRow";
    const label = document.createElement("strong"); label.textContent = binding.name;
    const board = document.createElement("select"); board.setAttribute("aria-label",binding.name+" board");
    board.append(selectOption("Board A",1),selectOption("Board B",2)); board.value=binding.node;
    const pin = document.createElement("select"); pin.setAttribute("aria-label",binding.name+" output pin");
    const fillPins = () => {
      const max = binding.node===2 && board2.startsWith("esp32") ? 33 : 13;
      pin.replaceChildren(...Array.from({length:max+1},(_,i)=>selectOption("Pin "+i,i)));
      binding.pin=clamp(binding.pin,0,max); pin.value=binding.pin;
    };
    fillPins();
    board.addEventListener("change",()=>{binding.node=Number(board.value);fillPins();});
    pin.addEventListener("change",()=>{binding.pin=Number(pin.value);});
    row.append(label,board,pin);
    if(choice.value!=="arm"){
      const dir=document.createElement("select");dir.className="directionSelect";dir.setAttribute("aria-label",binding.name+" direction pin");
      dir.append(selectOption("Forward only",-1),...Array.from({length:14},(_,i)=>selectOption("Direction pin "+i,i)));
      dir.addEventListener("change",()=>{binding.direction=Number(dir.value);});row.append(dir);
    }
    const slider=document.createElement("input");slider.type="range";slider.min=choice.value==="arm"?0:-255;slider.max=choice.value==="arm"?180:255;slider.value=binding.manual;slider.hidden=!test.checked;
    slider.setAttribute("aria-label",binding.name+" manual test");
    slider.addEventListener("input",()=>{binding.manual=Number(slider.value);});
    const value=document.createElement("output");value.textContent="0";binding.readout=value;
    row.append(slider,value);mapping.append(row);
  });
}
function readBinding(b) {
  if(test.checked)return b.manual;
  const values=outputs[b.node];
  if(choice.value==="arm") return values["servo:"+b.pin] ?? ((values["pwm:"+b.pin] ?? 0)*180/255);
  let speed=values["pwm:"+b.pin] ?? 0;
  if(b.direction>=0 && (values["pwm:"+b.direction] ?? 0)>0) speed=-speed;
  return speed;
}
choice.addEventListener("change",()=>{
  buildMappings(); reset();
  const url=new URL(location.href);url.searchParams.set("model",choice.value);history.replaceState(null,"",url);
});
test.addEventListener("change",()=>mapping.querySelectorAll('input[type="range"]').forEach(e=>e.hidden=!test.checked));
let paused=false, last=0, x=0, z=0, heading=0, wheel=0, joints=[90,90,90,90];
document.getElementById("pauseStage").addEventListener("click",e=>{paused=!paused;e.target.textContent=paused?"Resume motion":"Pause motion";});
function reset(){x=0;z=0;heading=0;wheel=0;joints=[90,90,90,90];}
document.getElementById("resetStage").addEventListener("click",reset);
const canvas=document.getElementById("projectCanvas"), ctx=canvas.getContext("2d");
let width=0,height=0,faces=[];
function rotateY(p,a){const c=Math.cos(a),s=Math.sin(a);return [p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c];}
function camera(p){
  const q=rotateY(p,-.72);
  return [q[0],q[1]*.87-q[2]*.49,q[1]*.49+q[2]*.87];
}
function project(p){const q=camera(p);const scale=Math.min(width/9,height/5.8);return [width/2+q[0]*scale,height*.68-q[1]*scale,q[2]];}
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
function draw(time){
  const rect=canvas.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,2);
  if(rect.width && rect.height && (width!==rect.width || height!==rect.height)){
    width=rect.width;height=rect.height;canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  const dt=last?Math.min((time-last)/1000,.05):0;last=time;
  if(width && height){
    const values=bindings.map(readBinding);
    bindings.forEach((b,i)=>{const text=Math.round(values[i])+(choice.value==="arm"?"°":" PWM");if(b.readout.textContent!==text)b.readout.textContent=text;});
    if(!paused){
      if(choice.value==="arm") joints=values.map((v,i)=>joints[i]+(v-joints[i])*Math.min(1,dt*8));
      else{
        const left=values[0]/255,right=values[1]/255;
        heading+=(right-left)*dt*1.8;
        const speed=(left+right)*.5*dt*2;
        x+=Math.sin(heading)*speed;z+=Math.cos(heading)*speed;wheel+=speed*4;
      }
    }
    const bg=ctx.createLinearGradient(0,0,0,height);bg.addColorStop(0,"#203746");bg.addColorStop(1,"#10212a");ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
    ctx.strokeStyle="#36515b";ctx.lineWidth=1;
    const ox=choice.value==="arm"?0:x%1,oz=choice.value==="arm"?0:z%1;
    for(let i=-9;i<=9;i++){
      for(const ends of [[[i-ox,0,-9-oz],[i-ox,0,9-oz]],[[-9-ox,0,i-oz],[9-ox,0,i-oz]]]){
        const [a,b]=ends.map(project);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
      }
    }
    faces=[];
    if(choice.value==="arm"){
      box([0,.16,0],[1.5,.3,1.5],"#467383");
      const base=(joints[0]-90)*Math.PI/90;
      box([0,.43,0],[.85,.3,.85],"#2aa99f",p=>rotateY(p,base));
      let origin=[0,.58,0], angle=(joints[1]-90)*Math.PI/180;
      for(let i=0;i<2;i++){
        const transform=armTransform(origin,base,angle+Math.PI/2);
        box([.85,0,0],[1.7,.25,.35],i?"#52c9b4":"#e0a650",transform);
        box([0,0,0],[.38,.38,.44],"#547786",transform);
        origin=transform([1.7,0,0]);angle+=(joints[i+2]-90)*Math.PI/180;
      }
      const grip=armTransform(origin,base,angle+Math.PI/2);
      const gap=.13+(joints[3]||0)/180*.3;
      box([.22,0,0],[.45,.16,.4],"#67919c",grip);
      for(const side of [-1,1])box([.55,0,side*gap],[.42,.12,.12],"#e4b568",grip);
    } else{
      const transform=p=>rotateY(p,heading);
      box([0,.48,0],[1.5,.28,2.1],"#2a9e9a",transform);
      box([0,.79,-.15],[1.02,.35,1.15],"#55c7b7",transform);
      box([0,1.02,.1],[.75,.16,.55],"#456c7c",transform);
      for(const side of [-1,1])for(const zz of choice.value==="rover"?[-.8,0,.8]:[-.72,.72])wheelModel(side*.82,zz,transform);
    }
    faces.sort((a,b)=>a.depth-b.depth);
    for(const f of faces){ctx.beginPath();f.points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=f.color;ctx.fill();ctx.strokeStyle="#14252d88";ctx.stroke();}
    ctx.fillStyle="#a9d7d3";ctx.font="12px Arial";ctx.fillText(paused?"Motion paused":test.checked?"Manual test":"Live simulated outputs",12,20);
  }
  requestAnimationFrame(draw);
}
buildMappings();requestAnimationFrame(draw);
})();
