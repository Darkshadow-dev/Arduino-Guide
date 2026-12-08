/*------------------------------------___  Main Script ___------------------------*/

/* FILE MAP: section routing, dropdowns, hardware animations, example tools, account sync, online-only controls and offline Workspace. Functions: getRouteHashId, getPageForRoute, activatePage, syncPageToHash, restorePageFromLocation, goHome, toggleDropdown, selectLink, updateDropdownTitles, startWireAnimation, filterExamples, copyCode, downloadCode, guideLoadLocalStorageData, guideLoadAccountFile, isOfflineFeatureRestricted, isOnlineOnlyControl, updateOfflineFeatureAvailability, initializeOfflineFeatureAvailability, getWorkspaceMode, ensureWorkspaceNotice, showWorkspaceNotice, getWorkspaceWorker, prepareOfflineWorkspace, updateWorkspace, toggleWorkspace. */

/*-------------___ Page script ___----------------*/

const LEGACY_STORAGE_KEY = "arduino-last-page";
const STORAGE_KEY = `${LEGACY_STORAGE_KEY}:${window.location.pathname}`;

try {
  localStorage.removeItem(LEGACY_STORAGE_KEY);
} catch (error) {
  console.warn("Could not clear the old guide page key:", error);
}

/* RESPONSIVE IMAGE LOADING START */
function initializeGuideImageLoading() {
  [...document.images].forEach((image, index) => {
    const aboveFold = index < 2 || image.closest("header, #header");
    if (!image.hasAttribute("loading")) image.loading = aboveFold ? "eager" : "lazy";
    if (!image.hasAttribute("decoding")) image.decoding = "async";
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeGuideImageLoading, { once: true });
} else {
  initializeGuideImageLoading();
}
/* RESPONSIVE IMAGE LOADING END */

/* ROUTE HASHES TO MULTI-PAGE SECTIONS */
function getRouteHashId(hash = window.location.hash) {
  const raw = typeof hash === "string" ? hash.replace(/^#/, "") : "";
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function getPageForRoute(id) {
  return document.getElementById(getRouteHashId(id));
}

function activatePage(id, save = true) {
  const requested = getRouteHashId(typeof id === "string" ? id : "");
  const target = getPageForRoute(requested);
  if (!target) return null;

  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  target.classList.add("active");

  updateDropdownTitles(requested);
  if (save) localStorage.setItem(STORAGE_KEY, requested);

  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });

  requestAnimationFrame(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo(0, 0);
  });

  return requested;
}

function scrollToRouteAnchor(id, page) {
  const anchor = document.getElementById(id);
  if (anchor && page && anchor !== page) {
    requestAnimationFrame(() => anchor.scrollIntoView({ block: "start" }));
  }
}

function syncPageToHash() {
  const id = getRouteHashId();
  if (!id) return;

  const page = getPageForRoute(id);
  // Keep an unresolved fragment intact. Rewriting it to #home makes valid
  // cross-page links impossible to recover from if a section loads late.
  if (!page) return;

  activatePage(id, false);
  scrollToRouteAnchor(id, page);
}

/* HOME BUTTON */
function goHome() {
  const activeId = activatePage("home");
  history.pushState(null, "", "#" + activeId);
}

/* DELEGATED NAV HANDLING
   The shared header is fetched asynchronously, so handle its links at document level. */
document.addEventListener("click", event => {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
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

  if (
    targetUrl.origin !== window.location.origin ||
    targetUrl.pathname !== window.location.pathname ||
    targetUrl.search !== window.location.search ||
    !targetUrl.hash
  ) return;

  const id = getRouteHashId(targetUrl.hash);
  const page = getPageForRoute(id);
  if (!page) return;

  event.preventDefault();
  activatePage(id);
  history.pushState(null, "", targetUrl.pathname + targetUrl.search + targetUrl.hash);
  scrollToRouteAnchor(id, page);
});

/* BACK / FORWARD */
window.addEventListener("hashchange", syncPageToHash);
window.addEventListener("popstate", syncPageToHash);

/* RESTORE THE TARGET SECTION AFTER THE DOCUMENT HAS LOADED */
function restorePageFromLocation() {
  const id = getRouteHashId();

  if (id) {
    const page = getPageForRoute(id);
    if (!page) return;

    activatePage(id);
    scrollToRouteAnchor(id, page);
    return;
  }

  const firstPage = document.querySelector(".page")?.id || "home";
  const savedPage = localStorage.getItem(STORAGE_KEY);
  const activeId = activatePage(savedPage || firstPage) || activatePage(firstPage) || "home";
  history.replaceState(null, "", "#" + activeId);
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
  if (!slides.length) return;

  const prev = gallery.querySelector(".gallery-prev");
  const next = gallery.querySelector(".gallery-next");

  let current = 0;

  function showSlide(i){

    slides.forEach(s=>s.classList.remove("active"));

    slides[i].classList.add("active");

    current = i;
  }

  if(prev) prev.addEventListener("click", ()=>{

    let i = current - 1;

    if(i < 0){
      i = slides.length - 1;
    }

    showSlide(i);

  });

  if(next) next.addEventListener("click", ()=>{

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

      if(!wireOverlay || !wireZoomImg || !wireZoomAnim) return;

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
      if(zoomPrev) zoomPrev.onclick = ()=>{

        let i = slideIndex - 1;

        if(i < 0){
          i = slides.length - 1;
        }

        slides[i].click();

      };

      if(zoomNext) zoomNext.onclick = ()=>{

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

if(wireOverlay){
wireOverlay.addEventListener("click",(e)=>{

  if(
    e.target === wireOverlay ||
    e.target === wireZoomImg
  ){
    wireOverlay.classList.remove("active");
  }

});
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

function copyCode(button){

  const codeBlock = button.closest(".code-block");

  if(!codeBlock) return;

  const pre = codeBlock.querySelector("pre");

  if(!pre) return;

  const code = pre.textContent;

  const notify = message => {
    if (typeof showPopup === "function") {
      showPopup(message);
    } else {
      const previous = button.textContent;
      button.textContent = message === "Code copied" ? "✓ Copied" : "Copy failed";
      setTimeout(() => { button.textContent = previous || "Copy"; }, 1200);
    }
  };

  (navigator.clipboard?.writeText
    ? navigator.clipboard.writeText(code)
    : Promise.reject(new Error("Clipboard access is unavailable.")))
    .then(() => {
      notify("Code copied");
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
        notify("Code copied");
      }catch(error){
        notify("Copy failed");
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

  if (typeof showPopup === "function") showPopup("Code downloaded");
  else {
    const previous = button.textContent;
    button.textContent = "✓ Downloaded";
    setTimeout(() => { button.textContent = previous || "Download"; }, 1200);
  }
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



/*--------------------------___ More page JS ___---------------------------*/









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
function checkOrientation(){
  let warning = document.getElementById("rotateWarning");
  if (!warning) {
    warning = document.createElement("div");
    warning.id = "rotateWarning";
    warning.innerHTML = '<div class="rotate-box"><h2></h2><p></p></div>';
    document.body.appendChild(warning);
  }

  const box = warning.querySelector(".rotate-box") || warning;
  let title = box.querySelector("h2");
  let detail = box.querySelector("p");
  if (!title) {
    title = document.createElement("h2");
    box.appendChild(title);
  }
  if (!detail) {
    detail = document.createElement("p");
    box.appendChild(detail);
  }
  title.textContent = "Laptop layout recommended";
  detail.textContent = "This guide is designed for computers. The editor and 3D models still work on mobile; landscape gives you more room.";

  let dismiss = box.querySelector(".rotate-dismiss");
  if (!dismiss) {
    dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.className = "rotate-dismiss";
    dismiss.setAttribute("aria-label", "Dismiss mobile layout tip");
    dismiss.textContent = "×";
    box.appendChild(dismiss);
  }
  if (dismiss.dataset.orientationBound !== "true") {
    dismiss.dataset.orientationBound = "true";
    dismiss.addEventListener("click", () => {
      try { sessionStorage.setItem("arduino-mobile-tip-dismissed", "1"); } catch (_) {}
      warning.style.display = "none";
    });
  }

  const mobile = window.matchMedia("(max-width: 900px)").matches;
  const portrait = window.matchMedia("(orientation: portrait)").matches;
  let dismissed = false;
  try { dismissed = sessionStorage.getItem("arduino-mobile-tip-dismissed") === "1"; } catch (_) {}
  warning.style.display = mobile && portrait && !dismissed ? "flex" : "none";
}

window.addEventListener("load", checkOrientation);
window.addEventListener("resize", checkOrientation);
window.addEventListener("orientationchange", checkOrientation);
window.addEventListener("pageshow", checkOrientation);


/* END PAGE, NAVIGATION, ANIMATION AND EXAMPLE HELPERS */

/* ================================================================   Account   ================================================================ */

const GUIDE_ACCOUNT_KEYS = [
    "arduinoTutorialProgress",
    "secret_ie",
    "arduino_code",
    "progress",
    "secret_ip",
    "secret_id",
    "arduinoExampleMode",
    "arduinoExample",
    "arduinoExampleCategory",
    "firebase:host:arduino-guideg-default-rtdb.europe-west1.firebasedatabase.app",
    "communityUser",
    "userId",
    "arduino_name",
    "legalReviewState",

    /* Main guide navigation */

    /* Arduino Code Editor — compile state */
    "arduino_compiled",
    "arduino_compiled_code",
    "arduino_compiled_name",
    "arduino_compile_success",

    /* Examples — newer selection state */
    "arduinoGuide_examplesCategory",
    "arduinoGuide_selectedExample",
    /* Quiz Hub / Code Challenge */
    "arduino-saved-projects",
    "arduino-code-progress"
];

/*
   Keys beginning with these prefixes are also stored
   inside the Arduino Guide Account.
*/
const GUIDE_ACCOUNT_KEY_PREFIXES = [
    "arduino-code-",
    "arduino-project-"
];

const GUIDE_ACCOUNT_FILENAME =
    "Arduino-Guide-Account.json";

let guideAccountFile = null;
let guideAccountLastModified = 0;
let guideAccountSaving = false;
let guideAccountLoading = false;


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


/* END GUIDE ACCOUNT SYNC */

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
const GUIDE_OFFLINE_CACHE_VERSION = "1.5.15";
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

    document.querySelectorAll("a, button").forEach(control => {
        if (!isOnlineOnlyControl(control)) return;

        if (control.dataset.offlineFeatureManaged !== "true") {
            control.dataset.offlineFeatureManaged = "true";
            control.dataset.offlineOriginalDisabled = "disabled" in control ? String(control.disabled) : "";
            control.dataset.offlineOriginalAriaDisabled = control.getAttribute("aria-disabled") ?? "__unset__";
            control.dataset.offlineOriginalTabindex = control.getAttribute("tabindex") ?? "__unset__";
        }

        control.classList.toggle("offline-disabled", restricted);
        if ("disabled" in control) {
            control.disabled = restricted || control.dataset.offlineOriginalDisabled === "true";
            return;
        }

        if (restricted) {
            control.setAttribute("aria-disabled", "true");
            control.setAttribute("tabindex", "-1");
        } else {
            const ariaDisabled = control.dataset.offlineOriginalAriaDisabled;
            const tabindex = control.dataset.offlineOriginalTabindex;
            if (ariaDisabled === "__unset__") control.removeAttribute("aria-disabled");
            else control.setAttribute("aria-disabled", ariaDisabled);
            if (tabindex === "__unset__") control.removeAttribute("tabindex");
            else control.setAttribute("tabindex", tabindex);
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

    const registration = await navigator.serviceWorker.register("../service-worker.js");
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

    const response = await fetch("../offline-manifest.json", { cache: "no-store" });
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

/* END OFFLINE WORKSPACE */
function initializeOfflineSystem() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("../service-worker.js")
    .then(registration => registration.update())
    .catch(error => console.error("[Offline] Registration failed:", error));
}
window.addEventListener("load", initializeOfflineSystem);


/* END FILE: ESP32 guide behavior */
