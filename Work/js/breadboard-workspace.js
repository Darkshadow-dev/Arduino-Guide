/* Live two-board breadboard inputs, serial bridge and LED indicators. */
(() => {
"use strict";
const params=new URLSearchParams(location.search);
let raw={type:"breadboard",esp:params.get("board2")==="esp32:esp32:esp32"};
try{if(params.has("cfg"))raw=JSON.parse(params.get("cfg"));}catch(_error){}
const config=IDEProjects.normalize({...raw,type:"breadboard"}),p=config.pins;
const frames=[document.getElementById("boardOne"),document.getElementById("boardTwo")];
const buttons=[0,0,0],stick=document.getElementById("benchStick");
const unwired=new Map();
let x=512,y=512;
document.getElementById("boardA").querySelector("strong").textContent=config.espA?"ESP32":"Arduino Uno";
document.getElementById("nameB").textContent=config.esp?"ESP32":"Arduino Uno";
for(const r of IDEProjects.roles("breadboard",config.esp,config.espA)){
 const tag=document.createElement("span");tag.dataset.role=r.key;tag.textContent=r.label+" · "+(typeof p[r.key]==="number"?((r.node===1?config.espA:config.esp)?"GPIO ":"D")+p[r.key]:p[r.key]);
 document.getElementById(r.node===1?"pinsA":"pinsB").append(tag);
}
function drawWires(){
 const circuit=document.getElementById("circuit"),layer=document.getElementById("wireLayer"),bounds=circuit.getBoundingClientRect();
 if(!bounds.width||!bounds.height)return;
 layer.setAttribute("viewBox","0 0 "+bounds.width+" "+bounds.height);layer.replaceChildren();
 for(const r of IDEProjects.roles("breadboard",config.esp,config.espA)){
  const tag=circuit.querySelector('[data-role="'+r.key+'"]');
  const part=circuit.querySelector('[data-part="'+(r.key.startsWith("joy")?"joy":r.key.startsWith("button")?"buttons":"leds")+'"]');
  if(!tag||!part)continue;
  const a=tag.getBoundingClientRect(),b=part.getBoundingClientRect();
  const x1=a.left+a.width/2-bounds.left,y1=a.top+a.height/2-bounds.top;
  const x2=b.left+b.width/2-bounds.left,y2=b.top+b.height/2-bounds.top;
  const path=document.createElementNS("http://www.w3.org/2000/svg","path");
  path.setAttribute("d","M "+x1+" "+y1+" C "+((x1+x2)/2)+" "+y1+", "+((x1+x2)/2)+" "+y2+", "+x2+" "+y2);
  path.setAttribute("fill","none");path.setAttribute("stroke",r.node===1?"#43cbbb":"#f0aa54");
  path.setAttribute("stroke-width","2");path.setAttribute("opacity",".65");layer.append(path);
 }
}
new ResizeObserver(drawWires).observe(document.getElementById("circuit"));
requestAnimationFrame(drawWires);
function send(){
 const scale=config.espA?4095/1023:1;
 frames[0].contentWindow?.postMessage({type:"GSE_WORKBENCH_INPUTS",analog:{[p.joyX]:Math.round(x*scale),[p.joyY]:Math.round(y*scale)},
  digital:{[p.button1]:buttons[0],[p.button2]:buttons[1],[p.button3]:buttons[2]}},location.origin);
}
frames.forEach((frame,i)=>{
 frame.addEventListener("load",send);
 const url=new URL("Arduino%20Uno.html",location.href);
 for(const [k,v] of Object.entries({gse:params.get("gse"+(i+1))||"",board:(i?config.esp:config.espA)?"esp32:esp32:esp32":"arduino:avr:uno",node:String(i+1),embed:"1",simVersion:"1.5.38"}))url.searchParams.set(k,v);
 frame.src=url.href;
});
window.addEventListener("message",e=>{
 if(e.origin!==location.origin||!e.data)return;
 const d=e.data,n=Number(d.node);
 if(![1,2].includes(n)||e.source!==frames[n-1].contentWindow)return;
 if(d.type==="GSE_WORKBENCH_OUTPUT"&&Number.isFinite(d.pin)){
  const warning=IDEProjects.outputWarning(config,n,d.pin),notice=document.getElementById("wireWarning");
  if(warning)unwired.set(n+":"+d.pin,warning);
  if(unwired.size){notice.hidden=false;notice.textContent=[...unwired.values()].slice(-4).join(" ");}
 }
 if(d.type==="GSE_WORKBENCH_OUTPUT"&&n===2&&d.kind==="pwm"){
  [1,2,3].forEach((i)=>{if(String(d.pin)===String(p["led"+i]))document.querySelectorAll("#benchLeds i")[i-1].classList.toggle("on",d.value>0);});
 }else if(d.type==="GSE_WORKBENCH_STATUS"){
  document.getElementById("benchStatus").textContent=d.text;
  if(d.level==="ready")send();
 }else if(d.type==="GSE_WORKBENCH_LOG"){
  const log=document.getElementById(n===1?"logA":"logB");log.textContent=(log.textContent+d.text).slice(-12000);
 }else if(d.type==="GSE_SOFTSERIAL_TX"){
  frames[n===1?1:0].contentWindow.postMessage({type:"GSE_SOFTSERIAL_RX",text:d.text},location.origin);
 }
});
function move(dx,dy){
 const length=Math.hypot(dx,dy),f=length>1?1/length:1;
 x=Math.round(512+dx*f*511);y=Math.round(512+dy*f*511);
 stick.querySelector("i").style.transform="translate(calc(-50% + "+dx*f*26+"px),calc(-50% + "+dy*f*26+"px))";
 send();
}
function point(e){const r=stick.getBoundingClientRect();move((e.clientX-r.left-r.width/2)/(r.width/2),(e.clientY-r.top-r.height/2)/(r.height/2));}
stick.addEventListener("pointerdown",e=>{stick.setPointerCapture(e.pointerId);point(e);});
stick.addEventListener("pointermove",e=>{if(stick.hasPointerCapture(e.pointerId))point(e);});
for(const event of ["pointerup","pointercancel","lostpointercapture"])stick.addEventListener(event,()=>move(0,0));
function button(i,on){buttons[i]=Number(on);document.querySelector('[data-button="'+(i+1)+'"]').setAttribute("aria-pressed",String(on));send();}
document.querySelectorAll("[data-button]").forEach(b=>{
 const i=Number(b.dataset.button)-1;
 b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);button(i,true);});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(event,()=>button(i,false));
 b.addEventListener("keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();button(i,true);}});
 b.addEventListener("keyup",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();button(i,false);}});
});
const keys=new Set();
function keysMove(){move(Number(keys.has("ArrowRight")||keys.has("d"))-Number(keys.has("ArrowLeft")||keys.has("a")),Number(keys.has("ArrowDown")||keys.has("s"))-Number(keys.has("ArrowUp")||keys.has("w")));}
window.addEventListener("keydown",e=>{
 if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d"].includes(e.key)){e.preventDefault();keys.add(e.key);keysMove();}
 else if(/^[123]$/.test(e.key))button(Number(e.key)-1,true);
});
window.addEventListener("keyup",e=>{
 if(keys.delete(e.key))keysMove();
 if(/^[123]$/.test(e.key))button(Number(e.key)-1,false);
});
window.addEventListener("blur",()=>{keys.clear();move(0,0);[0,1,2].forEach(i=>button(i,false));});
document.getElementById("backEditor").addEventListener("click",()=>history.back());
})();
