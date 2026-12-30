/* Header menus and the standalone board reference. */
(function(){
"use strict";
document.addEventListener("DOMContentLoaded",()=>{
 const id=name=>document.getElementById(name);
 const projects=id("ideProjectsMenu"),examples=id("ideExamplesMenu");
 projects.querySelectorAll("[data-project], [data-level], [data-workbench-example]").forEach(button=>button.addEventListener("click",()=>{
  if(button.dataset.workbenchExample)loadWorkbenchProject(button.dataset.workbenchExample);
  else if(button.dataset.project)IDEBuilder.open(button.dataset.project);
  else{setProjectLevel(button.dataset.level);updateBoardHint();}
 }));
 function renderExamples(){
  const query=id("exampleSearch").value.trim().toLowerCase(),groups=new Map();
  for(const option of id("examples").options){
   if(!option.value||option.hidden||option.disabled||!option.textContent.toLowerCase().includes(query))continue;
   if(option.parentElement.tagName==="OPTGROUP"&&option.parentElement.hidden)continue;
   const group=option.parentElement.tagName==="OPTGROUP"?option.parentElement.label:"Sketches";
   if(!groups.has(group))groups.set(group,[]);groups.get(group).push(option);
  }
  const list=id("exampleMenuItems");list.replaceChildren();
  for(const [name,options] of groups){
   const section=document.createElement("section");section.className="exampleGroup";
   const title=document.createElement("h3");title.textContent=name;section.append(title);
   for(const option of options){
    const button=document.createElement("button");button.type="button";button.textContent=option.textContent;
    button.addEventListener("click",()=>{id("examples").value=option.value;loadExample(option.value);examples.open=false;});section.append(button);
   }
   list.append(section);
  }
  if(!groups.size){const p=document.createElement("p");p.textContent="No matching examples.";list.append(p);}
 }
 id("exampleSearch").addEventListener("input",renderExamples);
 window.addEventListener("ide-example-availability-changed",renderExamples);
 renderExamples();
 const dialog=id("pinReferenceDialog"),board=id("pinReferenceBoard");
 const renderPins=()=>BoardPins.render(id("referencePinMap"),{board:board.value});
 id("pinReferenceButton").addEventListener("click",()=>{
  board.value=boardType(activeBoard)==="esp32:esp32:esp32"?"esp32":"uno";renderPins();dialog.showModal();
 });
 board.addEventListener("change",renderPins);
 id("closePinReference").addEventListener("click",()=>dialog.close());
 function placeMenu(menu){
  const panel=menu.querySelector(".ideMenuItems");if(!panel||!menu.open)return;
  panel.style.left="0px";panel.style.right="auto";
  const rect=panel.getBoundingClientRect(),shift=Math.min(0,window.innerWidth-8-rect.right);
  panel.style.left=Math.max(8-rect.left,shift)+"px";
  panel.style.maxHeight=Math.max(90,Math.min(480,window.innerHeight-rect.top-10))+"px";
 }
 const menus=[...document.querySelectorAll(".ideMenu")];
 menus.forEach(menu=>{
  menu.addEventListener("toggle",()=>placeMenu(menu));
  menu.addEventListener("keydown",event=>{
   if(event.key==="Escape"&&menu.open){menu.open=false;menu.querySelector("summary").focus();}
  });
 });
 window.addEventListener("resize",()=>menus.forEach(placeMenu));
});
})();
