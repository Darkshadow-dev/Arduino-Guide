/*------------------------------------___  Main Script ___------------------------*/

/* FILE MAP: page routing and saved state; shared dropdowns; animations and guide tools; account import/export; offline Workspace, service-worker caching, online-only controls and AG Labs. Route functions: getRouteHashId, getRouteTarget, activatePage, syncPageToHash, restorePageFromLocation, goHome. Offline controls: isOfflineFeatureRestricted, isOnlineOnlyControl, updateOfflineFeatureAvailability, initializeOfflineFeatureAvailability. Workspace functions: getWorkspaceMode, ensureWorkspaceNotice, positionWorkspaceNotice, showWorkspaceNotice, updateWorkspaceButton, getWorkspaceWorker, prepareOfflineWorkspace, updateWorkspace, toggleWorkspace, initializeWorkspace, initializeOfflineSystem. */

const LEGACY_STORAGE_KEY = "arduino-last-page";
const STORAGE_KEY = `${LEGACY_STORAGE_KEY}:${window.location.pathname}`;

// The old global key is shared by every guide file and was also restored from
// account files. Keep route memory local to this file and discard that legacy value.
try {
  localStorage.removeItem(LEGACY_STORAGE_KEY);
} catch (error) {
  console.warn("Could not clear the old guide page key:", error);
}

function getRouteHashId(hash = window.location.hash) {
  const raw = typeof hash === "string" ? hash.replace(/^#/, "") : "";
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function getRouteTarget(id) {
  const target = document.getElementById(getRouteHashId(id));
  if (!target) return null;
  return { target, page: target.matches(".page") ? target : target.closest(".page") };
}

function activatePage(id, save = true) {
  const routeId = getRouteHashId(id);
  const route = getRouteTarget(routeId);
  if (!route) return null;

  const { target, page } = route;
  const activeTarget = page || target;

  if (page) {
    document.querySelectorAll(".page").forEach(item => {
      item.classList.toggle("active", item === page);
    });
  } else {
    target.classList.add("active");
  }

  const activeId = page?.id || target.id || routeId;
  updateDropdownTitles(activeId);
  if (save) localStorage.setItem(STORAGE_KEY, activeId);

  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });

  requestAnimationFrame(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo(0, 0);
    if (target !== activeTarget) target.scrollIntoView({ block: "start" });
  });

  return activeId;
}

function syncPageToHash() {
  const id = getRouteHashId();
  if (!id) return;

  const activeId = activatePage(id, false);
  const route = getRouteTarget(id);
  if (activeId && route && route.target !== route.page) {
    requestAnimationFrame(() => route.target.scrollIntoView({ block: "start" }));
  }
}

function goHome() {
  const activeId = activatePage("home");
  if (activeId && window.location.hash !== "#home") {
    history.pushState(null, "", "#home");
  }
}

/* Delegate navigation because the shared header is fetched asynchronously. */
document.addEventListener("click", event => {
  if (
    event.defaultPrevented ||
    (event.button !== 0 && event.detail !== 0) ||
    event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
  ) return;

  const link = event.target instanceof Element
    ? event.target.closest("nav a[href]")
    : null;
  if (!link || link.target === "_blank" || link.hasAttribute("download")) return;

  let targetUrl;
  try {
    targetUrl = new URL(link.href, window.location.href);
  } catch {
    return;
  }

  // Let the browser navigate to another file so it retains that file's fragment.
  if (
    targetUrl.origin !== window.location.origin ||
    targetUrl.pathname !== window.location.pathname ||
    targetUrl.search !== window.location.search ||
    !targetUrl.hash
  ) return;

  const id = getRouteHashId(targetUrl.hash);
  if (!getRouteTarget(id)) return;

  event.preventDefault();
  activatePage(id);
  if (targetUrl.href !== window.location.href) {
    history.pushState(null, "", targetUrl.pathname + targetUrl.search + targetUrl.hash);
  }
});

window.addEventListener("hashchange", syncPageToHash);
window.addEventListener("popstate", syncPageToHash);

function restorePageFromLocation() {
  const id = getRouteHashId();
  if (id) {
    const activeId = activatePage(id);
    if (!activeId) {
      const firstPage = document.querySelector(".page")?.id;
      if (firstPage) activatePage(firstPage, false);
    }
    return;
  }

  const firstPage = document.querySelector(".page")?.id || "home";
  const savedPage = localStorage.getItem(STORAGE_KEY);
  const activeId = (savedPage && activatePage(savedPage)) || activatePage(firstPage) || firstPage;
  history.replaceState(null, "", "#" + encodeURIComponent(activeId));
}

window.addEventListener("load", restorePageFromLocation, { once: true });
window.addEventListener("pageshow", event => {
  if (event.persisted) syncPageToHash();
});
/*----------- DROPDOWNS --------------*/
function toggleDropdown(btn, e) {
  e.stopPropagation();

  document.querySelectorAll(".dropdown").forEach(d => {
    if (d !== btn.closest(".dropdown")) {
      d.classList.remove("open");
      d.querySelector(".dropdown-menu").classList.remove("open");
    }
  });

  const dropdown = btn.closest(".dropdown");
  dropdown.classList.toggle("open");
  dropdown.querySelector(".dropdown-menu").classList.toggle("open");
}

function selectLink(link) {
  const dropdown = link.closest(".dropdown");
  dropdown.classList.remove("open");
  dropdown.querySelector(".dropdown-menu").classList.remove("open");
}

document.addEventListener("click", () => {
  document.querySelectorAll(".dropdown").forEach(d => {
    d.classList.remove("open");
    d.querySelector(".dropdown-menu").classList.remove("open");
  });
});
/*-----------------Dropdown title-----------------------------*/
function updateDropdownTitles(page){

  document.querySelectorAll(".dropdown").forEach(dropdown=>{

    const title = dropdown.querySelector(".dropdown-title");
    if(!title) return;

    // Save the default title once
    if(!title.dataset.defaultTitle){
      title.dataset.defaultTitle = title.textContent.trim();
    }

    const links = dropdown.querySelectorAll(".dropdown-menu a");

    let found = false;

    links.forEach(link=>{

      const href = link.getAttribute("href");

      if(href && href.endsWith("#" + page)){
        title.textContent = link.textContent.trim();
        found = true;
      }

    });

    // Restore the original title if page isn't in this dropdown
    if(!found){
      title.textContent = title.dataset.defaultTitle;
    }

  });

}

function toggleMenuDropdown(button, event) {
    event.stopPropagation();

    const menu = button.closest(".menu-dropdown");
    const isOpen = menu.classList.contains("open");

    // Close other menus
    document.querySelectorAll(".menu-dropdown.open").forEach(item => {
        item.classList.remove("open");
        item.querySelector(".menu-toggle")
            ?.setAttribute("aria-expanded", "false");
    });

    if (!isOpen) {
        menu.classList.add("open");
        button.setAttribute("aria-expanded", "true");
    }
}

// Close when clicking outside
document.addEventListener("click", () => {
    document.querySelectorAll(".menu-dropdown.open").forEach(menu => {
        menu.classList.remove("open");
        menu.querySelector(".menu-toggle")
            ?.setAttribute("aria-expanded", "false");
    });
});

/*------------ Side dropdown ----------------*/
/* deleted on 8/7/2026 at 10:28*/

function toggleLP(btn){
  const card = btn.parentElement;

  document.querySelectorAll(".lp-card").forEach(c=>{
    if(c!==card) c.classList.remove("active");
  });

  card.classList.toggle("active");
}

/*-------------- Animation on hardwarevi page --------------*/
/* ========================================= WIRE ANIMATIONS ========================================= */

const wireOverlay   = document.getElementById("wireOverlay");
const wireZoomImg   = document.getElementById("wireZoomImg");
const wireZoomAnim  = document.getElementById("wireZoomAnim");

const zoomPrev = document.getElementById("zoomPrev");
const zoomNext = document.getElementById("zoomNext");

/* =========================================
   ANIMATION ENGINE
========================================= */

/* =========================================
   FIXED ZOOM ANIMATION
========================================= */

function startWireAnimation(container){

  const frames = container.querySelectorAll(
    ".wire-frame, .wire-zoom-frame"
  );

  if(frames.length <= 1) return;

  let index = 0;

  frames.forEach((f,i)=>{
    f.style.display = i === 0 ? "block" : "none";
  });

  if(container.animInterval){
    clearInterval(container.animInterval);
  }

  container.animInterval = setInterval(()=>{

    frames[index].style.display = "none";

    index++;

    if(index >= frames.length){
      index = 0;
    }

    frames[index].style.display = "block";

  },700);

}

/* START ALL PAGE ANIMATIONS */
document.querySelectorAll("[data-wire-anim]").forEach(anim=>{
  startWireAnimation(anim);
});

/* =========================================
   GALLERIES
========================================= */

document.querySelectorAll("[data-wire-gallery]").forEach(gallery=>{

  const slides = gallery.querySelectorAll(".wire-slide");

  const prev = gallery.querySelector(".gallery-prev");
  const next = gallery.querySelector(".gallery-next");

  let current = 0;

  function showSlide(i){

    slides.forEach(s=>s.classList.remove("active"));

    slides[i].classList.add("active");

    current = i;
  }

  prev.addEventListener("click", ()=>{

    let i = current - 1;

    if(i < 0){
      i = slides.length - 1;
    }

    showSlide(i);

  });

  next.addEventListener("click", ()=>{

    let i = current + 1;

    if(i >= slides.length){
      i = 0;
    }

    showSlide(i);

  });

  /* =========================================
     ZOOM
  ========================================= */

  slides.forEach((slide,slideIndex)=>{

    slide.addEventListener("click", ()=>{

      wireOverlay.classList.add("active");

      /* IMAGE */
      const img = slide.querySelector(".wire-img");

      /* ANIMATION */
      const anim = slide.querySelector("[data-wire-anim]");

      wireZoomImg.style.display = "none";
      wireZoomAnim.style.display = "none";

      /* STATIC IMAGE */
      if(img){

        wireZoomImg.src = img.src;
        wireZoomImg.style.display = "block";

      }

      /* ANIMATION */
      if(anim){

        wireZoomAnim.innerHTML = "";

        const frames = anim.querySelectorAll(".wire-frame");

        frames.forEach(frame=>{

          const clone = document.createElement("img");

          clone.src = frame.src;
          clone.className = "wire-zoom-frame";

          wireZoomAnim.appendChild(clone);

        });

        wireZoomAnim.style.display = "block";

        startWireAnimation(wireZoomAnim);

      }

      /* OVERLAY ARROWS */
      zoomPrev.onclick = ()=>{

        let i = slideIndex - 1;

        if(i < 0){
          i = slides.length - 1;
        }

        slides[i].click();

      };

      zoomNext.onclick = ()=>{

        let i = slideIndex + 1;

        if(i >= slides.length){
          i = 0;
        }

        slides[i].click();

      };

    });

  });

});

/* =========================================
   CLOSE ZOOM
========================================= */

if (wireOverlay) {
    wireOverlay.addEventListener("click", (e) => {

        if (
            e.target === wireOverlay ||
            e.target === wireZoomImg
        ) {
            wireOverlay.classList.remove("active");
        }

    });
}


/* ================= IMAGE ZOOM ================= */

window.addEventListener(
    "DOMContentLoaded",
    () => {

        const overlay =
            document.getElementById(
                "zoomOverlay"
            );

        const overlayImg =
            document.getElementById(
                "zoomImg"
            );
        if (
            !overlay ||
            !overlayImg
        ) {
            console.log(
                "Image zoom elements not found. Skipping image zoom."
            );

            return;
        }

        /* OPEN */

        document.body.addEventListener(
            "click",
            (e) => {

                const box =
                    e.target.closest(
                        "[data-tut]"
                    );

                const img =
                    e.target.closest(
                        "img"
                    );

                if (
                    box &&
                    img
                ) {

                    overlayImg.src =
                        img.src;

                    overlay.classList.add(
                        "active"
                    );
                }

            }
        );

        /* CLOSE */

        overlay.addEventListener(
            "click",
            () => {

                overlay.classList.remove(
                    "active"
                );

            }
        );

    }
);

/*--------------___ Feedback functiones ___---------------------*/

function toggleCustomType(){
  const sel = document.getElementById("type");
  const custom = document.getElementById("customType");

  if(sel.value === "custom"){
    custom.style.display = "block";
    custom.focus();
  }else{
    custom.style.display = "none";
    custom.value = "";
  }
}
        function sendMail(form) {
            const name = document.getElementById("name").value;
            const email = document.getElementById("email").value;
            const subject = document.getElementById("subject").value;
            const message = document.getElementById("message").value;
            // Format mailto link
            const mailtoLink = `mailto:guidecommunity.contacts@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
                "Name: " + name + "\n" +
                "Email: " + email + "\n\n" +
                "Message:\n" + message
            )}`;

            // Open user's email client
            window.location.href = mailtoLink;
        }
function submitFeedback(){

  const typeSelect = document.getElementById("type");
  const customType = document.getElementById("customType");
  const idea = document.getElementById("idea").value;
  const user = document.getElementById("user").value || "Anonymous";

  const finalType = 
    typeSelect.value === "custom"
    ? customType.value
    : typeSelect.value;

  const subject = "Arduino Guide Feedback: " + finalType;

  const body =
    "Type: " + finalType + "\n" +
    "User: " + user + "\n\n" +
    "Message:\n" + idea;

  const mailtoLink =
    `mailto:guidecommunity.contacts@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  window.location.href = mailtoLink;
}

/*-------------------___ pdf download ___-------------------------------*/

/* Go to Feedback.html for the script leave it there*/

/*--------------------___ CLI download ___-----------------------------------*/
function DownloadScript(){

  const url = "https://github.com/user-attachments/files/28847876/Arduino-CLI-Help.py";

  const a = document.createElement("a");
  a.href = url;
  a.download = "arduino_cli_installer.py";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/*-------------------___ Example copy function + download ___---------------------------*/

function filterExamples(level){
  const items = document.querySelectorAll(".example-item");
  const headers = document.querySelectorAll(".examples-menu h3");

  items.forEach(item=>{
    if(level === "all" || item.dataset.level === level){
      item.style.display = "block";
    } else {
      item.style.display = "none";
    }
  });

  // hide empty headers
  headers.forEach(h=>{
    let next = h.nextElementSibling;
    let visible = false;

    while(next && !next.matches("h3")){
      if(next.style.display !== "none") visible = true;
      next = next.nextElementSibling;
    }

    h.style.display = visible ? "block" : "none";
  });
}

function copyCode(btn){
  const code = btn.parentElement.querySelector("pre").innerText;
  navigator.clipboard.writeText(code).then(()=>{
    btn.textContent="✓";
    setTimeout(()=>btn.textContent="Copy",900);
  });
}

function copyCode(button){

  const codeBlock = button.closest(".code-block");

  if(!codeBlock) return;

  const pre = codeBlock.querySelector("pre");

  if(!pre) return;

  const code = pre.textContent;

  navigator.clipboard.writeText(code)
    .then(() => {
      showPopup("Code copied");
    })
    .catch(() => {

      /* Fallback for local/file:// pages */
      const textarea = document.createElement("textarea");

      textarea.value = code;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";

      document.body.appendChild(textarea);

      textarea.select();

      try{
        document.execCommand("copy");
        showPopup("Code copied");
      }catch(error){
        showPopup("Copy failed");
      }

      textarea.remove();

    });

}

function downloadCode(button){

  const codeBlock = button.closest(".code-block");

  if(!codeBlock) return;

  const pre = codeBlock.querySelector("pre");

  if(!pre) return;

  const code = pre.textContent;

  let filename =
    codeBlock.dataset.filename || "arduino-example";

  /*
    Prevent duplicate extensions.
    blink-explanation -> blink-explanation.ino
  */

  if(!filename.toLowerCase().endsWith(".ino")){
    filename += ".ino";
  }

  const blob =
    new Blob([code], {
      type:"text/plain;charset=utf-8"
    });

  const url =
    URL.createObjectURL(blob);

  const link =
    document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);

  link.click();

  link.remove();

  URL.revokeObjectURL(url);

  showPopup("Code downloaded");
}


let cliMode = false;

function toggleView(){
  cliMode = !cliMode;

  const blocks = document.querySelectorAll(".code-block");

  blocks.forEach(block => {
    const pre = block.querySelector("pre");
    const title = block.parentElement.querySelector("h2");
    const text = block.parentElement.querySelector("p");

    if(cliMode){
      if(title) title.style.display = "none";
      if(text) text.style.display = "none";

      pre.style.background = "#000";
      pre.style.color = "#0f0";
      pre.style.fontFamily = "monospace";
      pre.style.fontSize = "14px";

    }else{
      if(title) title.style.display = "";
      if(text) text.style.display = "";

      pre.style.background = "";
      pre.style.color = "";
      pre.style.fontFamily = "";
      pre.style.fontSize = "";
    }
  });

  document.getElementById("viewToggle").textContent =
    cliMode ? "Normal View" : "CLI / IDE";
}

/* =========================================================   MOBILE TOUCH SUPPORT   ========================================================= */

if(window.matchMedia("(hover:none)").matches){

  /* dropdown touch */
  document.querySelectorAll(".dropdown-btn").forEach(btn=>{

    btn.addEventListener("touchstart",e=>{

      const dropdown=btn.closest(".dropdown");

      dropdown.classList.toggle("open");

      const menu=dropdown.querySelector(".dropdown-menu");

      if(menu){
        menu.classList.toggle("open");
      }

    },{passive:true});

  });

  /* side panels */
  document.querySelectorAll(".side-btn").forEach(btn=>{

    btn.addEventListener("touchstart",()=>{

      const panel=btn.parentElement.querySelector(".side-panel");

      if(panel){
        panel.classList.toggle("open");
      }

    },{passive:true});

  });

  /* gallery buttons */
  document.querySelectorAll(".gallery-btn").forEach(btn=>{

    btn.addEventListener("touchstart",()=>{
      btn.classList.add("touch-active");

      setTimeout(()=>{
        btn.classList.remove("touch-active");
      },120);

    },{passive:true});

  });

  /* smooth nav scroll */
  const nav=document.querySelector("nav");

  if(nav){

    let startX=0;
    let scrollLeft=0;

    nav.addEventListener("touchstart",e=>{

      startX=e.touches[0].pageX;
      scrollLeft=nav.scrollLeft;

    },{passive:true});

    nav.addEventListener("touchmove",e=>{

      const x=e.touches[0].pageX;
      const walk=(startX-x);

      nav.scrollLeft=scrollLeft+walk;

    },{passive:true});

  }

}
function checkOrientation() {

    const rotateWarning = document.getElementById("rotateWarning");

    // Skip pages without the rotation warning
    if (!rotateWarning) return;

    const mobile = window.innerWidth <= 900;

    const portrait = window.innerHeight > window.innerWidth;

    rotateWarning.style.display =
        (mobile && portrait) ? "flex" : "none";
}

window.addEventListener("load", checkOrientation);
window.addEventListener("resize", checkOrientation);
window.addEventListener("orientationchange", checkOrientation);


/* ================================================================   Account   ================================================================ */
/*
    Explicitly synchronized localStorage keys.

    Add new standalone storage IDs here whenever a new
    feature needs to be included in the Guide Account.
*/

const GUIDE_ACCOUNT_KEYS = [

    /* ------------------------------------------------------------
       Tutorial progress
       ------------------------------------------------------------ */

    "arduinoTutorialProgress",

    /* ------------------------------------------------------------
       User / account information
       ------------------------------------------------------------ */

    "secret_ie",
    "secret_ip",
    "secret_id",

    "communityUser",
    "userId",
    "arduino_name",

    /* Workspace state */
    "workspace",

    /* Optional legal-document review marks */
    "legalReviewState",

    /* ------------------------------------------------------------
       Arduino examples — original selection system
       ------------------------------------------------------------ */

    "arduinoExampleMode",
    "arduinoExample",
    "arduinoExampleCategory",

    /* Arduino examples — newer selection system */

    "arduinoGuide_examplesCategory",
    "arduinoGuide_selectedExample",

    /* ------------------------------------------------------------
       Arduino Code Editor
       ------------------------------------------------------------ */

    "arduino_code",

    /* Compilation state */

    "arduino_compiled",
    "arduino_compiled_code",
    "arduino_compiled_name",
    "arduino_compile_success",

    /* Code editor progress */

    "arduino-code-progress",

    /* ------------------------------------------------------------
       Quiz Hub / Code Challenge
       ------------------------------------------------------------ */

    "arduino-saved-projects",

    /* ------------------------------------------------------------
       General progress
       ------------------------------------------------------------ */

    "progress",

    /* ------------------------------------------------------------
       Firebase
       ------------------------------------------------------------ */

    "firebase:host:arduino-guideg-default-rtdb.europe-west1.firebasedatabase.app"

];


/* ================================================================
   AUTOMATIC STORAGE PREFIXES
   ================================================================ */
const GUIDE_ACCOUNT_KEY_PREFIXES = [

    /* Arduino Code system */
    "arduino-code-",

    /* Arduino projects */
    "arduino-project-"

];


/* ================================================================
   ACCOUNT FILE SETTINGS
   ================================================================ */

const GUIDE_ACCOUNT_FILENAME =
    "Arduino-Guide-Account.json";


/* ================================================================
   ACCOUNT STATE
   ================================================================ */

let guideAccountFile = null;

let guideAccountLastModified = 0;

let guideAccountSaving = false;

let guideAccountLoading = false;


/* ================================================================
   EXCLUDED TEMPORARY STORAGE
   ================================================================ */

const GUIDE_ACCOUNT_EXCLUDED_KEYS = [

    // Code Blocks -> Editor drag-and-drop communication
    "codeBlocks_dragData",
"arduino-code-blocks-basic-leds"
];


/* ================================================================
   Account Key Detection
================================================================ */

function guideIsAccountKey(key){

    if(!key){
        return false;
    }

    if(
        GUIDE_ACCOUNT_KEYS.includes(key)
    ){
        return true;
    }

    return GUIDE_ACCOUNT_KEY_PREFIXES.some(
        prefix => key.startsWith(prefix)
    );
}


/* ================================================================
   Get Local Storage Data
================================================================ */

function guideGetLocalStorageData(){

    const data = {};

    /*
       Exact account keys
    */
    GUIDE_ACCOUNT_KEYS.forEach(key => {

        const value =
            localStorage.getItem(key);

        if(value !== null){

            data[key] = value;

        }

    });

    /*
       Prefix-based account keys
    */
    for(
        let index = 0;
        index < localStorage.length;
        index++
    ){

        const key =
            localStorage.key(index);

        if(
            !key ||
            data[key] !== undefined
        ){
            continue;
        }

        if(
            GUIDE_ACCOUNT_KEY_PREFIXES.some(
                prefix =>
                    key.startsWith(prefix)
            )
        ){

            const value =
                localStorage.getItem(key);

            if(value !== null){

                data[key] = value;

            }

        }

    }

    return data;
}


/* ================================================================
   Load Local Storage Data
================================================================ */

function guideLoadLocalStorageData(data){

    if(
        !data ||
        typeof data !== "object"
    ){
        return;
    }

    guideAccountLoading = true;

    try{

        Object.keys(data).forEach(key => {

            if(
                !guideIsAccountKey(key)
            ){
                return;
            }

            const value =
                data[key];

            if(
                value === null ||
                value === undefined
            ){

                localStorage.removeItem(key);

            }else{

                localStorage.setItem(
                    key,
                    String(value)
                );

            }

        });

    }finally{

        guideAccountLoading = false;

    }

}


/* ================================================================
   Create Account
================================================================ */

async function createGuideAccount(){

    if(!window.showSaveFilePicker){

        alert(
            "Your browser does not support direct account files.\n\n" +
            "Please use a Chromium-based browser such as Chrome or Edge."
        );

        return;

    }

    try{

        guideAccountFile =
            await window.showSaveFilePicker({

                suggestedName:
                    GUIDE_ACCOUNT_FILENAME,

                types: [
                    {
                        description:
                            "Arduino Guide Account",

                        accept: {
                            "application/json":
                                [".json"]
                        }
                    }
                ]

            });

        await guideSaveAccountFile();

        await guideStoreAccountHandle();

        guideStartAccountWatcher();

        console.log(
            "Arduino Guide account created."
        );

    }catch(error){

        if(
            error.name !==
            "AbortError"
        ){

            console.error(
                "Could not create Arduino Guide account:",
                error
            );

        }

    }

}


/* ================================================================
   Open Account
================================================================ */

async function openGuideAccount(){

    if(!window.showOpenFilePicker){

        alert(
            "Your browser does not support account files."
        );

        return;

    }

    try{

        const handles =
            await window.showOpenFilePicker({

                multiple:false,

                types: [
                    {
                        description:
                            "Arduino Guide Account",

                        accept: {
                            "application/json":
                                [".json"]
                        }
                    }
                ]

            });

        guideAccountFile =
            handles[0];

        await guideLoadAccountFile();

        await guideStoreAccountHandle();

        guideStartAccountWatcher();

        console.log(
            "Arduino Guide account loaded."
        );

    }catch(error){

        if(
            error.name !==
            "AbortError"
        ){

            console.error(
                "Could not open Arduino Guide account:",
                error
            );

        }

    }

}


/* ================================================================
   Save Account File
================================================================ */

async function guideSaveAccountFile(){

    if(!guideAccountFile){
        return;
    }

    if(guideAccountSaving){
        return;
    }

    guideAccountSaving = true;

    try{

        const data =
            guideGetLocalStorageData();

        const account = {

            format:
                "Arduino Guide Account",

            version:
                2,

            updated:
                new Date().toISOString(),

            data:
                data

        };

        const writable =
            await guideAccountFile.createWritable();

        await writable.write(
            JSON.stringify(
                account,
                null,
                4
            )
        );

        await writable.close();

        const file =
            await guideAccountFile.getFile();

        guideAccountLastModified =
            file.lastModified;

    }catch(error){

        console.error(
            "Could not save Arduino Guide account:",
            error
        );

    }finally{

        guideAccountSaving = false;

    }

}


/* ================================================================
   Load Account File
================================================================ */

async function guideLoadAccountFile(){

    if(!guideAccountFile){
        return;
    }

    if(guideAccountLoading){
        return;
    }

    guideAccountLoading = true;

    try{

        const file =
            await guideAccountFile.getFile();

        const text =
            await file.text();

        const account =
            JSON.parse(text);

        if(
            !account ||
            account.format !==
                "Arduino Guide Account" ||
            !account.data
        ){

            console.warn(
                "This is not a valid Arduino Guide account file."
            );

            return;

        }

        guideLoadLocalStorageData(
            account.data
        );

        guideAccountLastModified =
            file.lastModified;

        window.dispatchEvent(
            new CustomEvent(
                "arduinoAccountLoaded",
                {
                    detail:
                        account.data
                }
            )
        );

        console.log(
            "Arduino Guide account loaded from file."
        );

    }catch(error){

        console.error(
            "Could not load Arduino Guide account:",
            error
        );

    }finally{

        guideAccountLoading = false;

    }

}


/* ================================================================
   Check Account File
================================================================ */

async function guideCheckAccountFile(){

    if(!guideAccountFile){
        return;
    }

    try{

        const file =
            await guideAccountFile.getFile();

        if(
            file.lastModified !==
            guideAccountLastModified
        ){

            console.log(
                "Arduino Guide account changed. Reloading..."
            );

            await guideLoadAccountFile();

        }

    }catch(error){

        console.warn(
            "Could not check Arduino Guide account file:",
            error
        );

    }

}


/* ================================================================
   Account File Watcher
================================================================ */

function guideStartAccountWatcher(){

    if(!guideAccountFile){
        return;
    }

    if(window.guideAccountWatcher){

        clearInterval(
            window.guideAccountWatcher
        );

    }

    window.guideAccountWatcher =
        setInterval(
            guideCheckAccountFile,
            1000
        );

}


/* ================================================================
   Local Storage Watcher
================================================================ */

function guideWatchLocalStorage(){

    const originalSetItem =
        localStorage.setItem.bind(
            localStorage
        );

    const originalRemoveItem =
        localStorage.removeItem.bind(
            localStorage
        );

    const originalClear =
        localStorage.clear.bind(
            localStorage
        );


    /* ------------------------------------------------------------
       setItem
    ------------------------------------------------------------ */

    localStorage.setItem =
        function(key,value){

            const result =
                originalSetItem(
                    key,
                    value
                );

            if(
                !guideAccountLoading &&
                guideIsAccountKey(key) &&
                guideAccountFile
            ){

                guideSaveAccountFile();

            }

            return result;

        };


    /* ------------------------------------------------------------
       removeItem
    ------------------------------------------------------------ */

    localStorage.removeItem =
        function(key){

            const result =
                originalRemoveItem(key);

            if(
                !guideAccountLoading &&
                guideIsAccountKey(key) &&
                guideAccountFile
            ){

                guideSaveAccountFile();

            }

            return result;

        };


    /* ------------------------------------------------------------
       clear
    ------------------------------------------------------------ */

    localStorage.clear =
        function(){

            const result =
                originalClear();

            if(
                !guideAccountLoading &&
                guideAccountFile
            ){

                guideSaveAccountFile();

            }

            return result;

        };

}


/* ================================================================
   Storage Event
================================================================ */

window.addEventListener(
    "storage",
    function(event){

        if(
            guideIsAccountKey(
                event.key
            ) &&
            guideAccountFile
        ){

            guideSaveAccountFile();

        }

    }
);


/* ================================================================
   IndexedDB - Account Handle
================================================================ */

function guideOpenHandleDB(){

    return new Promise(
        (resolve,reject) => {

            const request =
                indexedDB.open(
                    "ArduinoGuideAccountDB",
                    1
                );

            request.onupgradeneeded =
                function(){

                    const db =
                        request.result;

                    if(
                        !db.objectStoreNames.contains(
                            "account"
                        )
                    ){

                        db.createObjectStore(
                            "account"
                        );

                    }

                };

            request.onsuccess =
                function(){

                    resolve(
                        request.result
                    );

                };

            request.onerror =
                function(){

                    reject(
                        request.error
                    );

                };

        }
    );

}


/* ================================================================
   Store Account Handle
================================================================ */

async function guideStoreAccountHandle(){

    if(!guideAccountFile){
        return;
    }

    try{

        const db =
            await guideOpenHandleDB();

        const transaction =
            db.transaction(
                "account",
                "readwrite"
            );

        transaction
            .objectStore("account")
            .put(
                guideAccountFile,
                "fileHandle"
            );

    }catch(error){

        console.warn(
            "Could not remember account file:",
            error
        );

    }

}


/* ================================================================
   Restore Account Handle
================================================================ */

async function guideRestoreAccountHandle(){

    try{

        const db =
            await guideOpenHandleDB();

        const handle =
            await new Promise(
                (resolve,reject) => {

                    const transaction =
                        db.transaction(
                            "account",
                            "readonly"
                        );

                    const request =
                        transaction
                            .objectStore(
                                "account"
                            )
                            .get(
                                "fileHandle"
                            );

                    request.onsuccess =
                        () =>
                            resolve(
                                request.result
                            );

                    request.onerror =
                        () =>
                            reject(
                                request.error
                            );

                }
            );

        if(!handle){
            return false;
        }

        let permission =
            await handle.queryPermission({
                mode:"readwrite"
            });

        if(
            permission !==
            "granted"
        ){

            permission =
                await handle.requestPermission({
                    mode:"readwrite"
                });

        }

        if(
            permission !==
            "granted"
        ){

            return false;

        }

        guideAccountFile =
            handle;

        await guideLoadAccountFile();

        guideStartAccountWatcher();

        console.log(
            "Arduino Guide account automatically restored."
        );

        return true;

    }catch(error){

        console.warn(
            "Could not restore Arduino Guide account:",
            error
        );

        return false;

    }

}


/* ================================================================
   Initialize Account System
================================================================ */

async function initializeGuideAccountSystem(){

    guideWatchLocalStorage();

    await guideRestoreAccountHandle();

}


/* ================================================================
   Start
================================================================ */

window.addEventListener(
    "load",
    function(){

        initializeGuideAccountSystem();

    }
);


/* ================================================================
   OFFLINE WORKSPACE
   Cache guide files before enabling offline mode
================================================================ */

// Current state
let workspaceActive = false;
let workspacePending = false;
let workspaceNoticeTimer = null;
let workspaceHeaderObserver = null;
const GUIDE_OFFLINE_CACHE_VERSION = "1.5.17";
const WORKSPACE_NOTICE_SEEN_KEY = "arduino-offline-notice-seen";

// Keep community links and explicitly online-only actions unavailable in Workspace.
let offlineFeatureObserver = null;
let offlineFeatureRefreshQueued = false;

function isOfflineFeatureRestricted() {
    return localStorage.getItem("workspace") === "on" || !navigator.onLine;
}

function isOnlineOnlyControl(control) {
    if (control.hasAttribute("data-online-only")) return true;
    const label = (control.getAttribute("aria-label") || control.title || control.textContent || "")
        .trim()
        .toLowerCase();
    const destination = `${control.getAttribute("href") || ""} ${control.getAttribute("onclick") || ""}`;
    return label === "community" || /community/i.test(destination);
}

function updateOfflineFeatureAvailability() {
    const restricted = isOfflineFeatureRestricted();
    const actuallyOffline = !navigator.onLine;

document.querySelectorAll("[data-offline-only]").forEach(link => {
    link.hidden = !restricted;
});

    // Disable online-only controls when Workspace is active or offline.
    document.querySelectorAll("a, button").forEach(control => {
        if (!isOnlineOnlyControl(control)) return;

        if (control.dataset.offlineFeatureManaged !== "true") {
            control.dataset.offlineFeatureManaged = "true";
            control.dataset.offlineOriginalDisabled =
                "disabled" in control ? String(control.disabled) : "";
            control.dataset.offlineOriginalAriaDisabled =
                control.getAttribute("aria-disabled") ?? "__unset__";
            control.dataset.offlineOriginalTabindex =
                control.getAttribute("tabindex") ?? "__unset__";
        }

        control.classList.toggle("offline-disabled", restricted);

        if ("disabled" in control) {
            control.disabled =
                restricted ||
                control.dataset.offlineOriginalDisabled === "true";
            return;
        }

        if (restricted) {
            control.setAttribute("aria-disabled", "true");
            control.setAttribute("tabindex", "-1");
        } else {
            const ariaDisabled = control.dataset.offlineOriginalAriaDisabled;
            const tabindex = control.dataset.offlineOriginalTabindex;

            if (ariaDisabled === "__unset__") {
                control.removeAttribute("aria-disabled");
            } else {
                control.setAttribute("aria-disabled", ariaDisabled);
            }

            if (tabindex === "__unset__") {
                control.removeAttribute("tabindex");
            } else {
                control.setAttribute("tabindex", tabindex);
            }
        }
    });
}


function scheduleOfflineFeatureRefresh() {
    if (offlineFeatureRefreshQueued) return;
    offlineFeatureRefreshQueued = true;
    requestAnimationFrame(() => {
        offlineFeatureRefreshQueued = false;
        updateOfflineFeatureAvailability();
    });
}

function initializeOfflineFeatureAvailability() {
    document.addEventListener("click", event => {
        if (!isOfflineFeatureRestricted()) return;
        const control = event.target.closest?.("a, button");
        if (!control || !isOnlineOnlyControl(control)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
    }, true);

    window.addEventListener("online", updateOfflineFeatureAvailability);
    window.addEventListener("offline", updateOfflineFeatureAvailability);
    window.addEventListener("workspace-state-changed", updateOfflineFeatureAvailability);
    window.addEventListener("storage", event => {
        if (event.key === "workspace" || event.key === "workspaceMode") {
            updateOfflineFeatureAvailability();
        }
    });

    updateOfflineFeatureAvailability();
    if (document.body && !offlineFeatureObserver) {
        offlineFeatureObserver = new MutationObserver(records => {
            const controlsAdded = records.some(record => Array.from(record.addedNodes).some(node =>
                node.nodeType === 1 && (node.matches("a, button") || node.querySelector("a, button"))
            ));
            if (controlsAdded) scheduleOfflineFeatureRefresh();
        });
        offlineFeatureObserver.observe(document.body, { childList: true, subtree: true });
    }
}

initializeOfflineFeatureAvailability();


// Read saved mode
function getWorkspaceMode() {
    return localStorage.getItem("workspaceMode") || "auto";
}


// Save workspace state
function setWorkspaceState(enabled) {

    const newState = enabled ? "on" : "off";

    const changed = workspaceActive !== enabled;

    workspaceActive = enabled;

    if (localStorage.getItem("workspace") !== newState) {
        localStorage.setItem("workspace", newState);
    }

    // Apply visual state
    document.body.classList.toggle(
        "workspace-active",
        enabled
    );

    updateWorkspaceButton();

    // Notify Firebase only when state changes
    if (changed) {

        window.dispatchEvent(
            new Event("workspace-state-changed")
        );

        console.log(
            enabled
                ? "Workspace activated"
                : "Workspace deactivated"
        );

    }

    return changed;

}


// Start Workspace
function startWorkspace() {

    if (workspaceActive) return false;

    return setWorkspaceState(true);

}


// Stop Workspace
function stopWorkspace() {

    if (!workspaceActive) return false;

    return setWorkspaceState(false);

}


/* WORKSPACE NOTICE: place progress and status below the header button. */
function ensureWorkspaceNotice() {

    let notice = document.getElementById("workspaceNotice");
    if (notice) return notice;

    if (!document.getElementById("workspaceNoticeStyles")) {
        const style = document.createElement("style");
        style.id = "workspaceNoticeStyles";
        style.textContent = `
            .workspace-notice{position:fixed;z-index:100000;left:12px;top:64px;width:min(360px,calc(100vw - 24px));box-sizing:border-box;padding:12px 14px;background:#102235;color:#fff;border:1px solid #18a7aa;border-radius:10px;box-shadow:0 10px 32px #0005;font:14px/1.45 Arial,sans-serif;opacity:0;pointer-events:none;transition:opacity .25s}
            .workspace-notice.visible{opacity:1}
            .workspace-notice strong{display:block;margin-bottom:3px}
            .workspace-notice progress{display:block;width:100%;height:8px;margin-top:10px;accent-color:#23c5bd}
            .workspace-notice small{display:block;margin-top:4px;color:#bfd3e2}
        `;
        document.head.append(style);
    }

    notice = document.createElement("section");
    notice.id = "workspaceNotice";
    notice.className = "workspace-notice";
    notice.setAttribute("role", "status");
    notice.setAttribute("aria-live", "polite");
    notice.innerHTML = "<strong></strong><span></span><progress max=\"100\" value=\"0\" hidden></progress><small hidden></small>";
    document.body.append(notice);
    return notice;
}


function positionWorkspaceNotice() {

    const notice = document.getElementById("workspaceNotice");
    if (!notice) return;

    const button = document.querySelector(".account-btn.workspace");
    if (!button) {
        notice.style.left = "12px";
        notice.style.top = "64px";
        return;
    }

    const rect = button.getBoundingClientRect();
    const width = Math.min(360, window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
    notice.style.left = `${left}px`;
    notice.style.top = `${rect.bottom + 8}px`;
}


function showWorkspaceNotice(title, detail = "", percent = null, persistent = false) {

    const notice = ensureWorkspaceNotice();
    notice.querySelector("strong").textContent = title;
    notice.querySelector("span").textContent = detail;

    const progress = notice.querySelector("progress");
    const label = notice.querySelector("small");
    progress.hidden = percent === null;
    label.hidden = percent === null;
    if (percent !== null) {
        progress.value = Math.max(0, Math.min(100, percent));
        label.textContent = `${Math.round(progress.value)}%`;
    }

    notice.classList.add("visible");
    positionWorkspaceNotice();
    clearTimeout(workspaceNoticeTimer);
    if (!persistent) {
        workspaceNoticeTimer = setTimeout(() => notice.classList.remove("visible"), 4200);
    }
}


function hideWorkspaceNotice() {
    clearTimeout(workspaceNoticeTimer);
    document.getElementById("workspaceNotice")?.classList.remove("visible");
}


function updateWorkspaceButton() {
    const button = document.querySelector(".account-btn.workspace");
    if (!button) return;

    button.disabled = workspacePending;
    button.setAttribute("aria-pressed", String(workspaceActive));
    button.setAttribute("aria-busy", String(workspacePending));
    button.title = workspacePending
        ? "Preparing offline Workspace"
        : workspaceActive ? "Close offline Workspace" : "Prepare offline Workspace";
}


function watchWorkspaceHeader() {
    updateWorkspaceButton();
    const header = document.getElementById("header");
    if (!header || workspaceHeaderObserver || !("MutationObserver" in window)) return;

    workspaceHeaderObserver = new MutationObserver(updateWorkspaceButton);
    workspaceHeaderObserver.observe(header, { childList: true, subtree: true });
}


function announceWorkspaceEnabled() {
    if (localStorage.getItem(WORKSPACE_NOTICE_SEEN_KEY) === "1") {
        hideWorkspaceNotice();
        return;
    }

    localStorage.setItem(WORKSPACE_NOTICE_SEEN_KEY, "1");
    showWorkspaceNotice("You’re in offline mode", "Guide pages are saved on this device.");
}


async function getWorkspaceWorker() {

    if (!("serviceWorker" in navigator)) {
        throw new Error("Offline Workspace needs service worker support and HTTPS or localhost.");
    }

    const registration = await navigator.serviceWorker.register("./service-worker.js", { updateViaCache: "none" });
    await registration.update();

    const installing = registration.installing;
    if (installing && installing.state !== "activated") {
        await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => finish(new Error("The offline cache service did not activate in time.")), 30000);
            const finish = error => {
                clearTimeout(timeout);
                installing.removeEventListener("statechange", checkState);
                error ? reject(error) : resolve();
            };
            const checkState = () => {
                if (installing.state === "activated") finish();
                else if (installing.state === "redundant") finish(new Error("The offline cache service could not update."));
            };
            installing.addEventListener("statechange", checkState);
            checkState();
        });
    }

    const ready = await navigator.serviceWorker.ready;
    const worker = registration.active || navigator.serviceWorker.controller || ready.active;
    if (!worker) throw new Error("The offline cache service is not ready. Reload this page and retry.");
    return worker;
}


async function prepareOfflineWorkspace() {

    const response = await fetch("./offline-manifest.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load the offline file list.");

    const urls = await response.json();
    if (!Array.isArray(urls) || urls.length === 0) throw new Error("The offline file list is empty.");

    const worker = await getWorkspaceWorker();
    await new Promise((resolve, reject) => {
        const channel = new MessageChannel();
        let finished = false;
        const finish = error => {
            if (finished) return;
            finished = true;
            clearTimeout(timeout);
            channel.port1.close();
            error ? reject(error) : resolve();
        };
        const timeout = setTimeout(() => finish(new Error("Offline preparation took too long. Check the connection and retry.")), 180000);

        channel.port1.onmessage = event => {
            const data = event.data || {};
            if (data.type === "CACHE_PROGRESS") {
                const failedCount = Number(data.failed) || 0;
                const savedCount = Math.max(0, data.done - failedCount);
                const percent = data.total ? Math.floor(savedCount / data.total * 100) : 100;
                const detail = failedCount
                    ? `Saved ${savedCount} of ${data.total}; ${failedCount} failed so far.`
                    : `Saving guide files (${data.done} of ${data.total})…`;
                showWorkspaceNotice("Preparing offline Workspace", detail, percent, true);
            } else if (data.type === "CACHE_COMPLETE") {
                const failed = Array.isArray(data.failed) ? data.failed : [];
                if (failed.length) {
                    console.error("[Offline] Files not saved to the Workspace cache:", failed);
                    const names = failed.slice(0, 4).map(path => {
                        try {
                            const pathname = new URL(path, document.baseURI).pathname;
                            return decodeURIComponent(pathname.slice(pathname.lastIndexOf("/") + 1));
                        } catch (_) {
                            return path;
                        }
                    });
                    const more = failed.length > names.length ? `, and ${failed.length - names.length} more` : "";
                    finish(new Error(`${failed.length} files could not be saved (${names.join(", ")}${more}). Check the connection; full paths are in the console.`));
                } else {
                    finish(null);
                }
            }
        };

        worker.postMessage({ type: "CACHE_GUIDE", urls }, [channel.port2]);
    });

    localStorage.setItem("arduino-guide-offline-cache", GUIDE_OFFLINE_CACHE_VERSION);
}


window.addEventListener("resize", positionWorkspaceNotice, { passive: true });
window.addEventListener("scroll", positionWorkspaceNotice, { passive: true });
window.addEventListener("arduinoAccountLoaded", updateWorkspace);
window.addEventListener("workspace-state-changed", updateWorkspaceButton);
window.addEventListener("load", watchWorkspaceHeader, { once: true });


// Determine whether Workspace should run
function updateWorkspace() {
    const mode = getWorkspaceMode();
    const cacheReady = localStorage.getItem("arduino-guide-offline-cache") === GUIDE_OFFLINE_CACHE_VERSION;
    const enabled = cacheReady && (mode === "on" || (mode === "auto" && !navigator.onLine));

    if (enabled) {
        const changed = startWorkspace();
        if (changed && !navigator.onLine) announceWorkspaceEnabled();
    } else {
        const wasActive = workspaceActive;
        stopWorkspace();
        if (wasActive && navigator.onLine) {
            showWorkspaceNotice("You’re online", "Online features are available again.");
        }
    }
    updateWorkspaceButton();
    updateOfflineFeatureAvailability();
}


// Manual toggle
async function toggleWorkspace() {
    if (workspacePending) return;

    if (workspaceActive) {
        localStorage.setItem("workspaceMode", "off");
        stopWorkspace();
        showWorkspaceNotice(
            navigator.onLine ? "You’re online" : "Offline Workspace closed",
            navigator.onLine ? "Online features are available again." : "This device still has no internet connection."
        );
        return;
    }

    const cacheReady = localStorage.getItem("arduino-guide-offline-cache") === GUIDE_OFFLINE_CACHE_VERSION;
    if (!navigator.onLine) {
        if (!cacheReady) {
            showWorkspaceNotice("Connect to prepare offline mode", "Prepare the Workspace cache while internet is available.");
            return;
        }
        localStorage.setItem("workspaceMode", "on");
        startWorkspace();
        announceWorkspaceEnabled();
        return;
    }

    workspacePending = true;
    updateWorkspaceButton();
    showWorkspaceNotice("Preparing offline Workspace", "Saving guide pages and learning files…", 0, true);

    try {
        await prepareOfflineWorkspace();
        localStorage.setItem("workspaceMode", "on");
        startWorkspace();
        announceWorkspaceEnabled();
    } catch (error) {
        localStorage.setItem("workspaceMode", "off");
        stopWorkspace();
        showWorkspaceNotice("Offline preparation stopped", error.message);
    } finally {
        workspacePending = false;
        updateWorkspaceButton();
    }
}


// Return to automatic mode
function resetWorkspaceMode() {

    localStorage.setItem("workspaceMode", "auto");

    updateWorkspace();

}


// Internet connection events
window.addEventListener("online", updateWorkspace);

window.addEventListener("offline", updateWorkspace);


// Other tabs changing the preference
window.addEventListener("storage", (event) => {

    if (
        event.key === "workspaceMode" ||
        event.key === "workspace"
    ) {
        updateWorkspace();
    }

});


// Initialize Workspace
function initializeWorkspace() {

    updateWorkspace();

}


// Run initialization
if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeWorkspace,
        { once: true }
    );

} else {

    initializeWorkspace();

}


/* ================================================================
   WORKSPACE DEBUG
================================================================ */

window.getWorkspaceStatus = function () {

    return {
        active: workspaceActive,
        mode: getWorkspaceMode(),
        online: navigator.onLine
    };

};


/* ================================================================
   ARDUINO GUIDE LABS
   Automatic unlock / Permanent local storage
================================================================ */

const AG_LABS_KEY = "ag_experimentalUnlocked";


/* Check whether AG Labs has been unlocked */

function isAGLabsUnlocked() {

    return localStorage.getItem(AG_LABS_KEY) === "true";

}


/* Unlock AG Labs permanently */

function unlockAGLabs() {

    if (isAGLabsUnlocked()) return;

    localStorage.setItem(AG_LABS_KEY, "true");

    console.log("[AG Labs] Experimental features unlocked!");

    updateAGLabs();

}


/* Update AG Labs availability */

function updateAGLabs() {

    const workspace =
        localStorage.getItem("workspace") === "on";

    const unlocked = isAGLabsUnlocked();

    // Permanent unlock indicator
    document.body.classList.toggle(
        "ag-labs-unlocked",
        unlocked
    );

    // Experimental features are usable in Workspace
    document.body.classList.toggle(
        "ag-labs-active",
        workspace && unlocked
    );

}


/* Check an individual experimental feature */

function isAGExperimentEnabled(feature) {

    if (!isAGLabsUnlocked()) return false;

    if (localStorage.getItem("workspace") !== "on") {
        return false;
    }

    const features = JSON.parse(
        localStorage.getItem("ag_experimentalFeatures") || "{}"
    );

    return features[feature] === true;

}


/* Enable or disable an individual experiment */

function setAGExperiment(feature, enabled) {

    const features = JSON.parse(
        localStorage.getItem("ag_experimentalFeatures") || "{}"
    );

    features[feature] = enabled;

    localStorage.setItem(
        "ag_experimentalFeatures",
        JSON.stringify(features)
    );

    updateAGLabs();

}


/* Automatically unlock when Workspace activates */

window.addEventListener("workspace-state-changed", () => {

    if (localStorage.getItem("workspace") === "on") {
        unlockAGLabs();
    }

    updateAGLabs();

});


/* Initialize on page load */

function initializeAGLabs() {

    if (localStorage.getItem("workspace") === "on") {
        unlockAGLabs();
    }

    updateAGLabs();

}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeAGLabs,
        { once: true }
    );

} else {

    initializeAGLabs();

}

/* ================================================================
   ARDUINO GUIDE OFFLINE SYSTEM
================================================================ */

function initializeOfflineSystem() {

    if (!("serviceWorker" in navigator)) {
        console.warn("[Offline] Service Workers unsupported.");
        return;
    }

    navigator.serviceWorker.register("./service-worker.js", { updateViaCache: "none" })
        .then(registration => {

            console.log("[Offline] Service Worker registered.");

            registration.update();

        })
        .catch(error => {

            console.error("[Offline] Registration failed:", error);

        });

}

window.addEventListener("load", initializeOfflineSystem);




