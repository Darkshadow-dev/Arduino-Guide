/* FILE MAP: load header/footer fragments relative to the current guide page. Function: loadComponent. */
async function loadComponent(id,file){

const element=document.getElementById(id);

if(!element)return;

const response=await fetch(file);

element.innerHTML=await response.text();

}


loadComponent(
"header",
"components/header.html",
);
loadComponent(
"footer",
"components/footer.html"
);

/* END FILE: root shared component loader */
