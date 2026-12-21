/* Interactive pin maps for the Uno R3 and a 30-pin ESP32 DevKit. */
(function(root){
"use strict";
const pin=(key,label,kind,detail)=>({key,label,kind,detail});
const unoDigital=n=>pin(n,"D"+n,"digital",
 (n===0||n===1?"USB serial RX/TX.":n===2||n===3?"Reserved for the project serial link.":"Digital input or output.")+
 ([3,5,6,9,10,11].includes(n)?" PWM capable.":"")+(n===13?" Onboard LED.":""));
const unoAnalog=n=>pin("A"+n,"A"+n,"analog","Analog input, also usable as a digital pin."+(n===4?" SDA for I²C.":n===5?" SCL for I²C.":""));
const power=(key,label,detail)=>pin(key,label,"power",detail);
const espPin=n=>pin(n,"GPIO "+n,[34,35,36,39].includes(n)?"input":"digital",
 ([34,35,36,39].includes(n)?"Input only. ADC1 analog input.": "Digital input or output.")+
 ([32,33].includes(n)?" ADC1 analog input.":"")+([16,17].includes(n)?" Reserved for the project serial link.":"")+
 ([0,2,5,12,15].includes(n)?" Boot strapping pin.":"")+
 ([1,3].includes(n)?" USB serial TX/RX.":"")+([21,22].includes(n)?" Often used for I²C.":""));
const gnd=n=>power("GND"+n,"GND","Ground reference. Connect component grounds together.");
const usb=power("USB","USB D+ / D−","USB data lines belong to the USB connector. They are not general-purpose header pins.");
const maps={
 uno:{name:"Arduino Uno R3",note:"5 V logic. D2 and D3 are reserved for the project serial link. D0 and D1 connect to USB serial.",
  groups:[["Digital",Array.from({length:14},(_,i)=>unoDigital(i))],
   ["Analog",Array.from({length:6},(_,i)=>unoAnalog(i))],
   ["Power and reference",[power("IOREF","IOREF","Board logic reference."),power("RESET","RESET","Resets the board when pulled low."),
    power("3V3","3.3V","3.3 V supply, limited current."),power("5V","5V","5 V supply, limited current."),gnd(1),gnd(2),
    power("VIN","VIN","External supply input."),power("AREF","AREF","Analog reference input."),usb]]]},
 esp32:{name:"ESP32 DevKit · 30 pin",note:"3.3 V logic. GPIO 16 and 17 are reserved for the project serial link. Flash pins 6–11 are not exposed on this map.",
  groups:[["Left header",[power("VIN","VIN / 5V","5 V supply input on many DevKit boards."),gnd(1),...[13,12,14,27,26,25,33,32,35,34,39,36].map(espPin),
   power("EN","EN","Enable/reset input.")]],
   ["Right header",[power("3V3","3V3","3.3 V supply. GPIO inputs are not 5 V tolerant."),gnd(2),...[15,2,4,16,17,5,18,19,21,3,1,22,23].map(espPin)]],
   ["USB",[usb]]]}
};
function render(container,{board="uno",assignments=[],selectedRole="",onAssign=null}={}){
 const map=maps[board]||maps.uno;
 container.replaceChildren();
 const heading=document.createElement("div");heading.className="pinMapHeading";
 const title=document.createElement("strong");title.textContent=map.name;heading.append(title);container.append(heading);
 const layout=document.createElement("div");layout.className="pinMapLayout";container.append(layout);
 const info=document.createElement("p");info.className="pinMapInfo";info.setAttribute("aria-live","polite");info.textContent="Select a pin to see its details.";
 for(const [name,pins] of map.groups){
  const group=document.createElement("section");group.className="pinMapGroup";
  const label=document.createElement("h4");label.textContent=name;group.append(label);
  const grid=document.createElement("div");grid.className="pinMapGrid";group.append(grid);
  for(const p of pins){
   const owners=assignments.filter(a=>String(a.pin)===String(p.key));
   const button=document.createElement("button");button.type="button";button.className="pinMapPin "+p.kind;
   button.classList.toggle("assigned",!!owners.length);button.classList.toggle("selected",owners.some(a=>a.key===selectedRole));
   button.textContent=p.label;button.title=p.detail+(owners.length?" · "+owners.map(a=>a.label).join(", "):"");
   button.addEventListener("click",()=>{
    info.textContent=p.label+" · "+p.detail+(owners.length?" Connected to "+owners.map(a=>a.label).join(", ")+".":"");
    if(onAssign&&selectedRole)onAssign(p,info);
   });
   grid.append(button);
  }
  layout.append(group);
 }
 const note=document.createElement("p");note.className="pinMapNote";note.textContent=map.note;container.append(info,note);
}
root.BoardPins={render,maps};
})(window);
