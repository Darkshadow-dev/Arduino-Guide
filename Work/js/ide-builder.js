/* IDE project files, workspace builder and two-board compilation. */
(function(root){
"use strict";
const key="arduino_ide_project_config";
const byId=id=>document.getElementById(id);
let draft;
let mapRole="";
function current(){
 try{const raw=JSON.parse(localStorage.getItem(key)||"null");return raw?IDEProjects.normalize(raw):null;}
 catch(_error){return null;}
}
function clear(){localStorage.removeItem(key);}
function renderPins(){
 const area=byId("builderPins");area.replaceChildren();
 const groups=[1,2].map(n=>{
  const field=document.createElement("fieldset"),legend=document.createElement("legend");
  legend.textContent="Board "+(n===1?"A":"B")+" · "+((n===1?draft.espA:draft.esp)?"ESP32":"Arduino Uno");
  field.append(legend);area.append(field);return field;
 });
 for(const r of IDEProjects.roles(draft.type,draft.esp,draft.espA)){
  const label=document.createElement("label"),name=document.createElement("span"),select=document.createElement("select");
  name.textContent=r.label;select.setAttribute("aria-label",r.label+" pin");
  for(const p of r.options){const option=document.createElement("option");option.value=String(p);option.textContent=typeof p==="number"?
   ((r.node===1?draft.espA:draft.esp)?"GPIO "+p:p>=14?"A"+(p-14):"D"+p):p;select.append(option);}
  select.value=String(draft.pins[r.key]);
  select.addEventListener("change",()=>{draft.pins[r.key]=select.value;showError();renderMap();});
  label.append(name,select);groups[r.node-1].append(label);
 }
 byId("builderWiring").textContent="Serial connection: A "+(draft.espA?"GPIO 17 TX":"D3 TX")+" → B "+(draft.esp?"GPIO 16 RX":"D2 RX")+
  ", B "+(draft.esp?"GPIO 17 TX":"D3 TX")+" → A "+(draft.espA?"GPIO 16 RX":"D2 RX")+". Connect grounds together."+
  (draft.esp!==draft.espA?" Use a suitable level shifter on the 5 V signal into the ESP32.":"")+
  (draft.esp||draft.espA?" ESP32 sketches require the ESP32 board package and ESPSoftwareSerial"+(draft.type==="arm"?" and ESP32Servo":"")+" libraries.":"")+
  (draft.type==="car"?" Connect motor outputs to a motor driver.":draft.type==="arm"?" Power servos from a suitable external supply.":" Use a resistor in series with each LED.")+
  " Buttons use active HIGH inputs with pull-down resistors.";
 showError();
 renderMap();
}
function renderMap(){
 if(!draft||!window.BoardPins)return;
 const node=Number(byId("pinMapBoard").value),roles=IDEProjects.roles(draft.type,draft.esp,draft.espA).filter(r=>r.node===node);
 if(!roles.some(r=>r.key===mapRole))mapRole=roles[0]?.key||"";
 const select=byId("pinMapRole");select.replaceChildren();
 for(const r of roles){const option=document.createElement("option");option.value=r.key;option.textContent=r.label;select.append(option);}
 select.value=mapRole;
 const role=roles.find(r=>r.key===mapRole);
 BoardPins.render(byId("builderPinMap"),{
  board:(node===1?draft.espA:draft.esp)?"esp32":"uno",
  assignments:roles.map(r=>{
   const p=draft.pins[r.key],isEsp=node===1?draft.espA:draft.esp;
   return {...r,pin:!isEsp&&typeof p==="number"&&p>=14?"A"+(p-14):p};
  }),selectedRole:mapRole,
  onAssign:(p,info)=>{
   const candidate=p.kind==="analog"&&role?.options.includes(14+Number(String(p.key).slice(1)))?14+Number(String(p.key).slice(1)):p.key;
   if(!role?.options.some(v=>String(v)===String(candidate))){info.textContent=p.label+" cannot be used for "+(role?.label||"this connection")+". "+p.detail;return;}
   const owner=roles.find(r=>r.key!==role.key&&(String(draft.pins[r.key])===String(candidate)||
    p.kind==="analog"&&String(draft.pins[r.key])===String(p.key)));
   if(owner){info.textContent=p.label+" is already connected to "+owner.label+".";return;}
   draft.pins[role.key]=candidate;renderPins();
  }
 });
}
function showError(){
 const error=IDEProjects.validate(draft);
 byId("builderError").textContent=error||"Serial pins are reserved for the board connection.";
 byId("ideBuilderForm").querySelector('[type="submit"]').disabled=!!error;
}
function open(type){
 draft=current()||IDEProjects.normalize({type:"breadboard",esp:pairEsp(boardPair,2),espA:pairEsp(boardPair,1)});
 if(type&&type!==draft.type)draft=IDEProjects.normalize({type,esp:draft.esp,espA:draft.espA});
 byId("builderType").value=draft.type;byId("builderBoard").value=draft.esp?"esp":"uno";byId("builderBoardA").value=draft.espA?"esp":"uno";
 byId("pinMapBoard").value="1";mapRole="";
 renderPins();byId("ideBuilderDialog").showModal();
}
function apply(config,sketches,name){
 const c=IDEProjects.normalize(config),error=IDEProjects.validate(c);if(error)throw Error(error);
 if(!Array.isArray(sketches)||sketches.length!==2||sketches.some(s=>typeof s!=="string"))throw Error("Two sketches are required.");
 setProjectLevel("intermediate");setBoardPair((c.espA?"esp32":"uno")+"-"+(c.esp?"esp32":"uno"));activeBoard=1;
 selectedWorkbenchProject=c.type;selectedWorkbenchExample=c.type==="car"?"traffic-world":c.type==="arm"?"arm-cargo":"breadboard";
 localStorage.setItem("arduino_workbench_project",selectedWorkbenchProject);
 localStorage.setItem("arduino_workbench_example",selectedWorkbenchExample);
 localStorage.setItem(key,JSON.stringify(c));
 boardSketches[1]=sketches[0];boardSketches[2]=sketches[1];
 editor.value=sketches[0];filename.value=name||filename.value||"project";
 localStorage.setItem("arduino_code_board2",sketches[1]);
 foldedCode.clear();updateAll();updateBoardControls();updateBoardHint();saveLocal();
 consoleBox.textContent="Project ready. Edit either board, then choose Compile or Simulator.";
 setStatus("idle");
}
function sketches(){
 boardSketches[activeBoard]=getExpandedEditorCode();
 return [boardSketches[1],boardSketches[2]];
}
function saveFile(){
 const config=current();
 const tabs=window.IDEFileTabs?.exportProject();
 if(tabs){
  const data={format:"arduino-guide-project",version:2,name:filename.value,workspace:tabs.workspace,projectId:tabs.projectId,project:tabs.project,config:config||tabs.project.config||null};
  saveLocal();
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download=(sanitizeName(data.name)||"project")+".arduinoproject";a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);return;
 }
 if(!config||projectLevel!=="intermediate"){saveFileSketch();return;}
 const data={format:"arduino-guide-project",version:1,name:filename.value,config,sketches:sketches()};
 saveLocal();
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
 const a=document.createElement("a");a.href=url;a.download=(sanitizeName(data.name)||"project")+".arduinoproject";a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function saveFileSketch(){root.saveFile();}
function openFile(){byId("ideProjectInput").click();}
function newFile(){clear();setProjectLevel("beginner");newProject();}
async function compile(){
 if(projectLevel!=="intermediate"){compileCode();return;}
 if(!navigator.onLine||localStorage.getItem("workspace")==="on"){consoleBox.textContent="Compilation requires an online workspace.";setStatus("error");return;}
 const codes=sketches();window.renderCompileArtifacts?.([]);lastHexUrl=null;downloadHexButton.disabled=true;downloadHexButton.textContent="Download HEX";consoleBox.textContent="Compiling both boards…";setStatus("running");
 try{
  const results=await Promise.all(codes.map(async(code,i)=>{
   return GuideCompile.run(API,{code,name:(filename.value||"project")+"-board-"+(i+1),board:boardType(i+1),files:window.IDEFileTabs?.compileFiles(i+1)},message=>{
    consoleBox.textContent="Board "+(i+1)+" - "+message;
   });
  }));
  const artifacts=results.map((result,index)=>result.success&&result.hex_url?{label:"Board "+(index===0?"A":"B")+" · "+boardLabel(index+1),type:result.artifact_type||"HEX",url:result.hex_url}:null).filter(Boolean);
  window.renderCompileArtifacts?.(artifacts);
  lastHexUrl=artifacts[0]?.url||null;
  downloadHexButton.disabled=!lastHexUrl;
  downloadHexButton.textContent=artifacts[0]?"Download "+artifacts[0].type:"Download HEX";
  consoleBox.textContent=results.map((r,i)=>"Board "+(i+1)+" · "+(r.success?"Success":"Failed")+"\n"+(formatCompilerOutput(r.output||r.error||"")||"No compiler output.")).join("\n\n");
  const ok=results.every(r=>r.success);setStatus(ok?"success":"error");compileInfo.textContent=ok?"Both boards compiled":"Compilation failed";
 }catch(error){consoleBox.textContent=error.message;setStatus("error");}
}
document.addEventListener("DOMContentLoaded",()=>{
 const dialog=byId("ideBuilderDialog");
 byId("filename").addEventListener("change",()=>{if(typeof saveLocal==="function")saveLocal();});
 for(const id of ["builderClose","builderCancel"])byId(id).addEventListener("click",()=>dialog.close());
 byId("builderType").addEventListener("change",e=>{draft=IDEProjects.normalize({type:e.target.value,esp:draft.esp,espA:draft.espA});renderPins();});
 byId("builderBoard").addEventListener("change",e=>{draft=IDEProjects.normalize({type:draft.type,esp:e.target.value==="esp",espA:draft.espA});renderPins();});
 byId("builderBoardA").addEventListener("change",e=>{draft=IDEProjects.normalize({type:draft.type,esp:draft.esp,espA:e.target.value==="esp"});renderPins();});
 byId("pinMapBoard").addEventListener("change",()=>{mapRole="";renderMap();});
 byId("pinMapRole").addEventListener("change",e=>{mapRole=e.target.value;renderMap();});
 byId("ideBuilderForm").addEventListener("submit",e=>{
  e.preventDefault();
  try{apply(draft,IDEProjects.generate(draft),filename.value);dialog.close();}catch(error){byId("builderError").textContent=error.message;}
 });
 byId("ideProjectInput").addEventListener("change",async e=>{
  const file=e.target.files[0];e.target.value="";if(!file)return;
  try{
   const data=JSON.parse(await file.text());
   if(data.format!=="arduino-guide-project")throw Error("This is not an Arduino Guide project file.");
   if(data.version===2&&data.project&&window.IDEFileTabs){window.IDEFileTabs.importProject(data);return;}
   if(data.version!==1||!data.config)throw Error("This Arduino Guide project file version is not supported.");
   apply(data.config,data.sketches,data.name);
  }catch(error){consoleBox.textContent="Could not open project: "+error.message;setStatus("error");}
 });
 document.querySelectorAll(".ideMenu").forEach(menu=>menu.addEventListener("click",e=>{
  if(e.target.closest("button"))menu.open=false;
  else if(e.target.closest("summary"))document.querySelectorAll(".ideMenu").forEach(other=>{if(other!==menu)other.open=false;});
 }));
 document.addEventListener("click",e=>{if(!e.target.closest(".ideMenu"))document.querySelectorAll(".ideMenu").forEach(m=>m.open=false);});
});
root.IDEBuilder={current,clear,open,apply,saveFile,openFile,newFile,compile};
})(window);
