/* Pin assignments and sketch generation shared by the IDE and workspaces. */
(function(root){
"use strict";
const digital=[4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19],analog=["A0","A1","A2","A3","A4","A5"];
const pwm=[5,6,9,10,11];
function baseRoles(type,esp){
 const a=(key,label,pin,options=digital)=>({key,label,pin,options,node:1});
 const b=(key,label,pin,options=digital)=>({key,label,pin,options,node:2});
 const inputs=[a("joyX","Joystick X","A1",analog),a("joyY","Joystick Y","A2",analog),
  a("button1","Button 1",7),a("button2","Button 2",8),a("button3","Button 3",12)];
 if(type==="car")return [...inputs,a("motorA","Left motor PWM",5,pwm),a("dirA","Left motor direction",4),
  a("boost","Boost output",10),a("brake","Brake output",11),a("lights","Lights output",13),
  a("handbrake","Handbrake input",9),a("brakeLed","Handbrake output",6),
  b("motorB","Right motor PWM",esp?25:6,esp?[25,26,27,32,33]:pwm),
  b("dirB","Right motor direction",esp?26:4,esp?[18,19,21,22,23,25,26,27,32,33]:digital)];
 if(type==="arm")return [...inputs,a("range","Grip sensor","A5",analog),a("base","Base servo",9),a("rangeLed","Grip indicator",13),
  b("shoulder","Shoulder servo",esp?18:10,esp?[18,19,21,22,23,25,26,27,32,33]:digital),
  b("armElbow","Elbow servo",esp?19:11,esp?[18,19,21,22,23,25,26,27,32,33]:digital),
  b("grip","Gripper servo",esp?21:12,esp?[18,19,21,22,23,25,26,27,32,33]:digital),
  b("armWrist","Wrist servo",esp?22:13,esp?[18,19,21,22,23,25,26,27,32,33]:digital)];
 return [...inputs,b("led1","LED 1",esp?18:10,esp?[18,19,21,22,23,25,26,27,32,33]:digital),
  b("led2","LED 2",esp?19:11,esp?[18,19,21,22,23,25,26,27,32,33]:digital),
  b("led3","LED 3",esp?21:13,esp?[18,19,21,22,23,25,26,27,32,33]:digital)];
}
const espOutputs=[2,4,5,12,13,14,15,18,19,21,22,23,25,26,27,32,33];
const espInputs=[...espOutputs,34,35,36,39],espAnalog=[32,33,34,35,36,39];
const espDefaults={joyX:34,joyY:35,range:36,button1:25,button2:26,button3:27,
 motorA:18,dirA:19,boost:21,brake:22,lights:23,handbrake:13,brakeLed:14,base:18,rangeLed:23};
function roles(type,esp,espA=false){
 return baseRoles(type,esp).map(r=>{
  const useEsp=r.node===1?espA:esp;
  const analog=["joyX","joyY","range"].includes(r.key);
  const input=r.key.startsWith("button")||r.key==="handbrake";
  const motor=r.key==="motorA"||r.key==="motorB";
  return {...r,source:r.pin,pin:r.node===1&&espA?espDefaults[r.key]:r.pin,
   options:useEsp?(analog?espAnalog:input?espInputs:espOutputs):r.options};
 });
}
function normalize(raw={}){
 const type=["car","arm","breadboard"].includes(raw.type)?raw.type:"breadboard",esp=raw.esp!==false,espA=raw.espA===true;
 const pins={};
 for(const r of roles(type,esp,espA)){
  const value=raw.pins?.[r.key];
  pins[r.key]=r.options.some(p=>String(p)===String(value))?r.options.find(p=>String(p)===String(value)):r.pin;
 }
 return {type,esp,espA,pins};
}
function validate(config){
 const c=normalize(config),used=new Set();
 for(const r of roles(c.type,c.esp,c.espA)){
  const p=c.pins[r.key],physical=!(r.node===1?c.espA:c.esp)&&typeof p==="number"&&p>=14?"A"+(p-14):p;
  const id=r.node+":"+physical;
  if(used.has(id))return "Board "+(r.node===1?"A":"B")+" has two connections on "+c.pins[r.key]+".";
  used.add(id);
 }
 return "";
}
function pin(c,node,original){
 const r=roles(c.type,c.esp,c.espA).find(r=>r.node===node&&String(r.source)===String(original));
 return r?c.pins[r.key]:original;
}
function remapSketch(source,c,node){
 return source.replace(/\b(pinMode|digitalRead|digitalWrite|analogRead|analogWrite|pulseIn)\s*\(\s*(A\d+|\d+)(?=\s*[,\)])/g,
  (_m,fn,p)=>fn+"("+pin(c,node,p.startsWith("A")?p:Number(p)))
  .replace(/\.attach\(\s*(\d+)\s*\)/g,(_m,p)=>".attach("+pin(c,node,Number(p))+")");
}
function generate(raw){
 const c=normalize(raw),error=validate(c);if(error)throw Error(error);
 function espFirst(source){
  if(!c.espA)return source;
  return source.replace("SoftwareSerial link(2, 3);","SoftwareSerial link(16, 17);")
   .replace("#include <Servo.h>","#include <ESP32Servo.h>")
   .replace(/analogRead\((\d+)\)/g,(_m,p)=>"map(analogRead("+p+"), 0, 4095, 0, 1023)");
 }
 if(c.type!=="breadboard"){
  const sketches=WorkbenchTemplates.get(c.type==="car"?"traffic-world":"arm-cargo",c.esp).sketches;
  return sketches.map((s,i)=>i===0?espFirst(remapSketch(s,c,1)):remapSketch(s,c,2));
 }
 const p=c.pins,serialA="#include <SoftwareSerial.h>\nSoftwareSerial link(2, 3);\n";
 const serialB="#include <SoftwareSerial.h>\nSoftwareSerial link("+(c.esp?"16, 17":"2, 3")+");\n";
 const a=serialA+"\nvoid setup(){\n  link.begin(9600);\n}\n\nvoid loop(){\n"+
  "  int first = digitalRead("+p.button1+");\n  int second = digitalRead("+p.button2+");\n"+
  "  if(analogRead("+p.joyX+") > 800) first = 1;\n  if(analogRead("+p.joyY+") > 800) second = 1;\n"+
  "  link.write(first ? 255 : 0);\n  link.write(second ? 255 : 0);\n  link.write(digitalRead("+p.button3+") ? 255 : 0);\n  delay(30);\n}\n";
 const b=serialB+"\nvoid setup(){\n"+[1,2,3].map(i=>"  pinMode("+p["led"+i]+", OUTPUT);").join("\n")+
  "\n  link.begin(9600);\n}\n\nvoid loop(){\n  if(link.available() >= 3){\n"+
  [1,2,3].map(i=>"    digitalWrite("+p["led"+i]+", link.read());").join("\n")+"\n  }\n  delay(10);\n}\n";
 return [espFirst(a),b];
}
function physicalPin(c,node,p){
 return !(node===1?c.espA:c.esp)&&typeof p==="number"&&p>=14&&p<=19?"A"+(p-14):p;
}
function outputWarning(c,node,p){
 const actual=String(physicalPin(c,node,p));
 const outputs=roles(c.type,c.esp,c.espA).filter(r=>r.node===node&&
  !["joyX","joyY","range","handbrake"].includes(r.key)&&!r.key.startsWith("button"));
 if(outputs.some(r=>String(physicalPin(c,node,c.pins[r.key]))===actual))return "";
 const label=(node===1?c.espA:c.esp)?"GPIO "+p:actual.startsWith("A")?actual:"D"+p;
 return "Board "+(node===1?"A":"B")+" wrote to "+label+", which has no assigned output.";
}
root.IDEProjects={roles,normalize,validate,pin,generate,physicalPin,outputWarning,espOutputs,espInputs,espAnalog};
})(window);
