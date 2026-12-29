/*------------------------------------___  Main Script ___------------------------*/

/* FILE MAP: page routing and saved state; shared dropdowns; animations and guide tools; account import/export; offline Workspace, service-worker caching, online-only controls and AG Labs. Route functions: getRouteHashId, getRouteTarget, activatePage, syncPageToHash, restorePageFromLocation, goHome. Offline controls: isOfflineFeatureRestricted, isOnlineOnlyControl, updateOfflineFeatureAvailability, initializeOfflineFeatureAvailability. Workspace functions: getWorkspaceMode, ensureWorkspaceNotice, positionWorkspaceNotice, showWorkspaceNotice, updateWorkspaceButton, getWorkspaceWorker, prepareOfflineWorkspace, updateWorkspace, toggleWorkspace, initializeWorkspace, initializeOfflineSystem. */

const LEGACY_STORAGE_KEY = "arduino-last-page";
const STORAGE_KEY = `${LEGACY_STORAGE_KEY}:${window.location.pathname}`;
const GUIDE_ROOT_URL = new URL(document.querySelector('meta[name="guide-root"]')?.content || "./", window.location.href);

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
  e?.stopPropagation();

  document.querySelectorAll(".dropdown").forEach(d => {
    if (d !== btn.closest(".dropdown")) {
      d.classList.remove("open");
      d.querySelector(".dropdown-menu")?.classList.remove("open");
      d.querySelector(".dropdown-btn")?.setAttribute("aria-expanded", "false");
    }
  });

  const dropdown = btn.closest(".dropdown");
  if (!dropdown) return;
  dropdown.classList.toggle("open");
  dropdown.querySelector(".dropdown-menu")?.classList.toggle("open", dropdown.classList.contains("open"));
  btn.setAttribute("aria-expanded", String(dropdown.classList.contains("open")));
}

function selectLink(link) {
  const dropdown = link.closest(".dropdown");
  dropdown?.classList.remove("open");
  dropdown?.querySelector(".dropdown-menu")?.classList.remove("open");
  dropdown?.querySelector(".dropdown-btn")?.setAttribute("aria-expanded", "false");
}

document.addEventListener("click", () => {
  document.querySelectorAll(".dropdown").forEach(d => {
    d.classList.remove("open");
    d.querySelector(".dropdown-menu")?.classList.remove("open");
    d.querySelector(".dropdown-btn")?.setAttribute("aria-expanded", "false");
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
    if (!menu) return;

    const isOpen = menu.classList.contains("open");

    // Close other menus
    document.querySelectorAll(".menu-dropdown.open").forEach(item => {
        if (item !== menu) {
            item.classList.remove("open");
            item.querySelector(".menu-toggle")
                ?.setAttribute("aria-expanded", "false");
        }
    });

    // Toggle this menu
    menu.classList.toggle("open", !isOpen);
    button.setAttribute("aria-expanded", String(!isOpen));
}

// Keep clicks inside the dropdown from reaching document
document.querySelectorAll(".menu-dropdown").forEach(menu => {
    menu.addEventListener("click", event => {
        event.stopPropagation();
    });
});

// Close only when clicking outside the dropdown
document.addEventListener("click", (event) => {
    if (event.target.closest(".menu-dropdown")) return;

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

  /* Dropdown buttons use their normal click event for touch and keyboard. */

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


    /* Workspace navigation layout */
    "arduino-offline-navigation",
    "arduino-offline-navigation-esp32",

"offline_auto_workspace",
"offline_auto_restore",
"offline_auto_cache",
"offline_community_online",
"offline_disable_online_links",
"offline_remember_workspace",
"offline_notifications",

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
let workspacePreparation = null;
let workspaceNoticeTimer = null;
let workspaceHeaderObserver = null;
const GUIDE_OFFLINE_CACHE_VERSION = "1.5.38";
const WORKSPACE_NOTICE_SEEN_KEY = "arduino-offline-notice-seen";

// Preferences are available before the header and Workspace initialize.
const OFFLINE_SETTINGS_DEFAULTS = {
    offline_auto_workspace: false,
    offline_auto_restore: false,
    offline_auto_cache: false,
    offline_special_downloads: false,
    offline_community_online: true,
    offline_disable_online_links: true,
    offline_remember_workspace: true,
    offline_notifications: true
};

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

function shouldDisableOnlineControl(control) {
    const label = (control.getAttribute("aria-label") || control.title || control.textContent || "").trim();
    const destination = `${control.getAttribute("href") || ""} ${control.getAttribute("onclick") || ""}`;
    if (/community/i.test(label + " " + destination)) {
        return !navigator.onLine || !getOfflineSetting("offline_community_online");
    }
    return isOfflineFeatureRestricted() && getOfflineSetting("offline_disable_online_links");
}

function updateOfflineFeatureAvailability() {
    const restricted = isOfflineFeatureRestricted();

    document.querySelectorAll("[data-offline-only]").forEach(link => {
        link.hidden = !restricted;
    });
    document.documentElement.classList.toggle("offline-features-restricted", restricted);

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

        const disabled = shouldDisableOnlineControl(control);
        control.classList.toggle("offline-disabled", disabled);

        if ("disabled" in control) {
            control.disabled =
                disabled ||
                control.dataset.offlineOriginalDisabled === "true";
            return;
        }

        if (disabled) {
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
        const control = event.target.closest?.("a, button");
        if (!control || !isOnlineOnlyControl(control) || !shouldDisableOnlineControl(control)) return;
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
    const storage = getOfflineSetting("offline_remember_workspace") ? localStorage : sessionStorage;
    return storage.getItem("workspaceMode") || "auto";
}

function setWorkspaceMode(mode) {
    const remember = getOfflineSetting("offline_remember_workspace");
    sessionStorage.setItem("workspaceMode", mode);
    if (remember) localStorage.setItem("workspaceMode", mode);
    else localStorage.removeItem("workspaceMode");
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

    if (!workspaceActive && localStorage.getItem("workspace") !== "on") return false;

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

    if (!persistent && !getOfflineSetting("offline_notifications") &&
        (title === "You’re online" || title === "You’re in offline mode" || title === "Offline Workspace closed")) return;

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
    const header = document.querySelector("header");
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

    const registration = await navigator.serviceWorker.register(new URL("service-worker.js", GUIDE_ROOT_URL), { updateViaCache: "none" });
    try { await registration.update(); } catch (error) {
        if (!registration.active) throw error;
    }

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


function prepareOfflineWorkspace() {
    if (!workspacePreparation) {
        workspacePreparation = performOfflinePreparation().finally(() => { workspacePreparation = null; });
    }
    return workspacePreparation;
}

// Automatic preparation shares the same download as the manual Workspace button.
function prepareWorkspaceAutomatically() {
    if (!navigator.onLine || !getOfflineSetting("offline_auto_cache") ||
        localStorage.getItem("arduino-guide-offline-cache") === GUIDE_OFFLINE_CACHE_VERSION) return;
    prepareOfflineWorkspace().then(updateWorkspace).catch(error => {
        console.warn("[Workspace] Automatic preparation could not finish:", error);
    });
}

async function performOfflinePreparation() {

    const manifestURL = new URL("offline-manifest.json", GUIDE_ROOT_URL);
    const response = await fetch(manifestURL, { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load the offline file list.");

    const entries = await response.json();
    const urls = Array.isArray(entries) ? entries.map(path => new URL(path, manifestURL).href) : [];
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
// Keep settings controls and availability in sync across open tabs.
window.addEventListener("storage", event => {
    if (!Object.prototype.hasOwnProperty.call(OFFLINE_SETTINGS_DEFAULTS, event.key)) return;
    updateOfflineSettingsSwitches();
    window.dispatchEvent(new CustomEvent("offline-settings-changed", {
        detail: { key: event.key, enabled: getOfflineSetting(event.key) }
    }));
});
window.addEventListener("offline-settings-changed", (event) => {
    const key = event.detail?.key;
    if (key === "offline_remember_workspace") {
        const mode = localStorage.getItem("workspaceMode") || sessionStorage.getItem("workspaceMode") || "auto";
        setWorkspaceMode(mode);
    }
    if (key === "offline_auto_workspace" || key === "offline_auto_restore") updateWorkspace();
    if (key === "offline_community_online" || key === "offline_disable_online_links") updateOfflineFeatureAvailability();
    if (key === "offline_auto_cache") prepareWorkspaceAutomatically();
});

// Determine whether Workspace should run
function updateWorkspace() {
    const mode = getWorkspaceMode();
    const cacheReady = localStorage.getItem("arduino-guide-offline-cache") === GUIDE_OFFLINE_CACHE_VERSION;
    const autoWorkspace = getOfflineSetting("offline_auto_workspace");
    const automatic = sessionStorage.getItem("workspaceAutoActivated") === "true";
    if (automatic && navigator.onLine && getOfflineSetting("offline_auto_restore")) {
        sessionStorage.removeItem("workspaceAutoActivated");
    }
    const keepAutomatic = automatic && navigator.onLine && !getOfflineSetting("offline_auto_restore");
    const autoActivate = mode === "auto" && autoWorkspace && !navigator.onLine;
    if (autoActivate && cacheReady) sessionStorage.setItem("workspaceAutoActivated", "true");
    const enabled = cacheReady && (mode === "on" || autoActivate || (mode === "auto" && keepAutomatic));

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
        setWorkspaceMode("off");
        sessionStorage.removeItem("workspaceAutoActivated");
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
        setWorkspaceMode("on");
        sessionStorage.removeItem("workspaceAutoActivated");
        startWorkspace();
        announceWorkspaceEnabled();
        return;
    }

    workspacePending = true;
    updateWorkspaceButton();
    showWorkspaceNotice("Preparing offline Workspace", "Saving guide pages and learning files…", 0, true);

    try {
        await prepareOfflineWorkspace();
        setWorkspaceMode("on");
        sessionStorage.removeItem("workspaceAutoActivated");
        startWorkspace();
        announceWorkspaceEnabled();
    } catch (error) {
        setWorkspaceMode("off");
        stopWorkspace();
        showWorkspaceNotice("Offline preparation stopped", error.message);
    } finally {
        workspacePending = false;
        updateWorkspaceButton();
    }
}


// Return to automatic mode
function resetWorkspaceMode() {

    setWorkspaceMode("auto");
    sessionStorage.removeItem("workspaceAutoActivated");

    updateWorkspace();

}


// Internet connection events
window.addEventListener("online", updateWorkspace);
window.addEventListener("online", prepareWorkspaceAutomatically);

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
    prepareWorkspaceAutomatically();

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


function toggleOfflineSettings() {
    const panel = document.getElementById("offlineSettingsPanel");
    const button = document.getElementById("offlineSettingsToggle");
    const arrow = document.getElementById("offlineSettingsArrow");

    if (!panel || !button) return;

    const opening = panel.hidden;

    panel.hidden = !opening;
    button.setAttribute("aria-expanded", String(opening));

    if (arrow) {
        arrow.textContent = "⌄";
    }

    if (opening) {
        updateOfflineSettingsSwitches();
    }
}

// Escape closes the innermost settings panel before closing the workspace menu.
document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    const panel = document.getElementById("offlineSettingsPanel");
    const menu = document.querySelector(".menu-dropdown.open");
    if (panel && !panel.hidden && menu?.contains(event.target)) {
        event.preventDefault();
        toggleOfflineSettings();
        document.getElementById("offlineSettingsToggle")?.focus();
    } else if (menu && menu.contains(event.target)) {
        event.preventDefault();
        menu.classList.remove("open");
        const toggle = menu.querySelector(".menu-toggle");
        toggle?.setAttribute("aria-expanded", "false");
        toggle?.focus();
    }
});



function getOfflineSetting(key) {
    const saved = localStorage.getItem(key);

    return saved === null
        ? OFFLINE_SETTINGS_DEFAULTS[key] ?? false
        : saved === "true";
}

function updateOfflineSettingsSwitches() {
    document.querySelectorAll(
        "#offlineSettingsPanel .example-switch[data-setting]"
    ).forEach(button => {
        const key = button.dataset.setting;

        if (!Object.prototype.hasOwnProperty.call(
            OFFLINE_SETTINGS_DEFAULTS, key
        )) return;

        const enabled = getOfflineSetting(key);

        button.classList.toggle("active", enabled);
        button.dataset.label = enabled ? "ON" : "OFF";
        button.setAttribute("aria-pressed", String(enabled));
    });
    const specialDownloads = document.getElementById("offlineSpecialDownloads");
    if (specialDownloads) {
        specialDownloads.hidden = !getOfflineSetting("offline_special_downloads");
    }
}

function toggleOfflineSetting(button) {
    const key = button.dataset.setting;

    if (!Object.prototype.hasOwnProperty.call(
        OFFLINE_SETTINGS_DEFAULTS, key
    )) return;

    const enabled = !getOfflineSetting(key);

    localStorage.setItem(key, String(enabled));

    updateOfflineSettingsSwitches();

    window.dispatchEvent(new CustomEvent(
        "offline-settings-changed",
        { detail: { key, enabled } }
    ));
}

// Initialize existing and dynamically inserted switches
function initializeOfflineSettings() {
    updateOfflineSettingsSwitches();
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeOfflineSettings
    );
} else {
    initializeOfflineSettings();
}

// Header is dynamically injected
const offlineSettingsObserver = new MutationObserver(() => {
    updateOfflineSettingsSwitches();
});

offlineSettingsObserver.observe(document.documentElement, {
    childList: true,
    subtree: true
});


/* =========================================================
   OFFLINE WORKSPACE — NAVIGATION EDITOR v2
   Drag / Drop / Dropdowns / Restore / Save / Animations
========================================================= */

const OFFLINE_NAV_KEY = "arduino-offline-navigation";
const OFFLINE_NAV_VERSION = 2;

let offlineNavEditing = false;
let offlineNavBaseHTML = null;
let offlineNavCurrent = null;
let offlineNavDragged = null;
let offlineNavDragSource = null;
let offlineNavEventsReady = false;


/* =========================================================
   BASIC HELPERS
========================================================= */

function getOfflineNav() {
    return document.querySelector("header nav");
}

function getOfflineNavTray() {
    return document.getElementById("offlineNavTrayItems");
}

function getOfflineNavSavedData() {
    try {
        const data = JSON.parse(
            localStorage.getItem(OFFLINE_NAV_KEY) || "null"
        );

        return data?.version === OFFLINE_NAV_VERSION ? data : null;

    } catch (error) {
        console.warn("[Navigation] Could not read saved navigation:", error);
        return null;
    }
}

function createOfflineNavId() {
    return "nav-" + Math.random().toString(36).slice(2, 11);
}

function getOfflineNavItem(link) {
    return link?.closest(".offline-nav-item") || null;
}


/* =========================================================
   CONTAINER IDENTIFIERS
========================================================= */

function prepareOfflineNavContainers(nav) {

    nav.dataset.navContainerId = "main-navigation";

    nav.querySelectorAll(".dropdown-menu").forEach(menu => {

        if (!menu.dataset.navContainerId) {
            menu.dataset.navContainerId = createOfflineNavId();
        }

    });

}

function rememberOfflineNavOrigin(item) {

    const link = item.querySelector("a");
    const parent = item.parentElement;

    if (!link || !parent || parent.id === "offlineNavTrayItems") return;

    if (!parent.dataset.navContainerId) {
        parent.dataset.navContainerId = createOfflineNavId();
    }

    const children = Array.from(parent.children);
    const index = children.indexOf(item);

    const previous = children[index - 1];
    const next = children[index + 1];

    link.dataset.navOriginContainer = parent.dataset.navContainerId;
    link.dataset.navOriginIndex = String(index);

    link.dataset.navOriginPrevious =
        previous?.querySelector("a")?.dataset.navItemId ||
        previous?.dataset.navItemId || "";

    link.dataset.navOriginNext =
        next?.querySelector("a")?.dataset.navItemId ||
        next?.dataset.navItemId || "";

}



/* =========================================================
   OFFLINE NAVIGATION — MOTION ENGINE
========================================================= */

const OFFLINE_NAV_MOTION = {
    duration: 360,
    easing: "cubic-bezier(.22, 1, .36, 1)",
    fast: 180,
    slow: 520
};

function animateOfflineNavChange(action) {
    const nav = getOfflineNav();
    const tray = getOfflineNavTray();

    const elements = [
        ...(nav?.querySelectorAll(
            ".offline-nav-item, .dropdown"
        ) || []),
        ...(tray?.querySelectorAll(
            ".offline-nav-item"
        ) || [])
    ];

    const positions = new Map();

    elements.forEach(element => {
        positions.set(
            element,
            element.getBoundingClientRect()
        );
    });

    action();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    requestAnimationFrame(() => {
        positions.forEach((before, element) => {
            if (!element.isConnected) return;

            const after = element.getBoundingClientRect();

            const x = before.left - after.left;
            const y = before.top - after.top;

            if (Math.abs(x) < 1 && Math.abs(y) < 1) return;

            element.animate([
                {
                    transform: `translate(${x}px, ${y}px)`,
                    opacity: .75
                },
                {
                    transform: "translate(0, 0)",
                    opacity: 1
                }
            ], {
                duration: OFFLINE_NAV_MOTION.duration,
                easing: OFFLINE_NAV_MOTION.easing
            });
        });
    });
}


/* =========================================================
   ENTRY / EXIT ANIMATIONS
========================================================= */

function animateOfflineNavEntry(element) {
    if (!element) return;

    element.animate([
        {
            opacity: 0,
            transform: "translateY(12px) scale(.96)",
            filter: "blur(4px)"
        },
        {
            opacity: 1,
            transform: "translateY(0) scale(1)",
            filter: "blur(0)"
        }
    ], {
        duration: OFFLINE_NAV_MOTION.slow,
        easing: OFFLINE_NAV_MOTION.easing
    });
}

function animateOfflineNavExit(element, callback) {
    if (!element) {
        callback?.();
        return;
    }

    const animation = element.animate([
        {
            opacity: 1,
            transform: "translateY(0) scale(1)"
        },
        {
            opacity: 0,
            transform: "translateY(15px) scale(.96)"
        }
    ], {
        duration: OFFLINE_NAV_MOTION.fast,
        easing: "ease-in"
    });

    animation.onfinish = () => callback?.();
}


/* =========================================================
   DRAG FEEDBACK
========================================================= */

function animateOfflineNavDropTarget(element) {
    if (!element) return;

    element.animate([
        { transform: "scale(1)" },
        { transform: "scale(1.025)" },
        { transform: "scale(1)" }
    ], {
        duration: 320,
        easing: OFFLINE_NAV_MOTION.easing
    });
}


/* =========================================================
   SAVE FEEDBACK
========================================================= */

function animateOfflineNavSaved(button) {
    if (!button) return;

    const original = button.innerHTML;

    button.innerHTML = "✓ Saved";
    button.classList.add("offline-nav-saved");

    button.animate([
        {
            transform: "scale(1)",
            boxShadow: "0 0 0 0 transparent"
        },
        {
            transform: "scale(1.08)",
            boxShadow: "0 0 22px #00c85388"
        },
        {
            transform: "scale(1)",
            boxShadow: "0 0 0 0 transparent"
        }
    ], {
        duration: 500,
        easing: OFFLINE_NAV_MOTION.easing
    });

    setTimeout(() => {
        button.innerHTML = original;
        button.classList.remove("offline-nav-saved");
    }, 1400);
}


/* =========================================================
   OFFLINE NAVIGATION — STUDIO STYLES
========================================================= */

function addOfflineNavEditorStyles() {
    if (document.getElementById("offlineNavEditorStyles")) return;

    const style = document.createElement("style");
    style.id = "offlineNavEditorStyles";

    style.textContent = `

    /* ================================================
       DESIGN SYSTEM
    ================================================ */

    :root {
        --nav-studio-accent: var(--accent, #00979d);
        --nav-studio-green: #00c853;
        --nav-studio-danger: #e74c3c;
        --nav-studio-glass: rgba(255,255,255,.78);
        --nav-studio-shadow: 0 12px 35px rgba(0,0,0,.13);
        --nav-studio-ease: cubic-bezier(.22,1,.36,1);
    }

    /* ================================================
       SAVE / RESET CONTROLS
    ================================================ */

    #saveOfflineNavigation,
    #resetOfflineNavigation {
        position: relative;
        overflow: hidden;
        border: 1px solid transparent;
        border-radius: 10px;
        padding: 10px 16px;
        margin: 4px;
        color: white;
        font-weight: 700;
        letter-spacing: .2px;
        cursor: pointer;
        transition:
            transform .25s var(--nav-studio-ease),
            box-shadow .25s ease,
            filter .25s ease;
    }

    #saveOfflineNavigation {
        background: linear-gradient(
            135deg,
            #00979d,
            #00bfa5
        );
        box-shadow: 0 4px 15px #00979d44;
    }

    #resetOfflineNavigation {
        background: linear-gradient(
            135deg,
            #c0392b,
            #e74c3c
        );
        box-shadow: 0 4px 15px #e74c3c33;
    }

    #saveOfflineNavigation::before,
    #resetOfflineNavigation::before {
        content: "";
        position: absolute;
        top: 0;
        left: -120%;
        width: 70%;
        height: 100%;
        background: linear-gradient(
            90deg,
            transparent,
            rgba(255,255,255,.3),
            transparent
        );
        transform: skewX(-20deg);
        transition: left .55s ease;
    }

    #saveOfflineNavigation:hover::before,
    #resetOfflineNavigation:hover::before {
        left: 150%;
    }

    #saveOfflineNavigation:hover,
    #resetOfflineNavigation:hover {
        transform: translateY(-3px);
        filter: brightness(1.12);
        box-shadow: 0 8px 22px #0003;
    }

    #saveOfflineNavigation:active,
    #resetOfflineNavigation:active {
        transform: scale(.95);
    }

    #saveOfflineNavigation.offline-nav-saved {
        background: linear-gradient(
            135deg,
            #00a844,
            #00c853
        );
    }

    /* ================================================
       EDITING NAVIGATION
    ================================================ */

    nav.offline-nav-editing {
        position: relative;
        isolation: isolate;
    }

    nav.offline-nav-editing .offline-nav-item {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        position: relative;
        border-radius: 9px;
        padding: 3px;
        transition:
            background .25s ease,
            transform .25s var(--nav-studio-ease),
            box-shadow .25s ease;
    }

    nav.offline-nav-editing .offline-nav-item:hover {
        background: color-mix(
            in srgb,
            var(--nav-studio-accent) 10%,
            transparent
        );
        box-shadow: 0 0 0 1px
            color-mix(in srgb,
            var(--nav-studio-accent) 30%,
            transparent);
    }

    nav.offline-nav-editing .offline-nav-item > a {
        cursor: grab;
        outline: 1px dashed
            color-mix(in srgb,
            var(--nav-studio-accent) 65%,
            transparent);
        outline-offset: 3px;
        border-radius: 5px;
        transition:
            color .2s ease,
            background .2s ease;
    }

    nav.offline-nav-editing .offline-nav-item > a:hover {
        color: var(--nav-studio-accent);
    }

    nav.offline-nav-editing .offline-nav-item > a:active {
        cursor: grabbing;
    }

    /* ================================================
       DROPDOWNS
    ================================================ */

    nav.offline-nav-editing .dropdown {
        position: relative;
        border-radius: 10px;
        outline: 1px dashed
            color-mix(in srgb,
            var(--nav-studio-green) 65%,
            transparent);
        outline-offset: 3px;
        transition:
            background .25s ease,
            box-shadow .25s ease,
            transform .25s var(--nav-studio-ease);
    }

    nav.offline-nav-editing .dropdown:hover {
        background: color-mix(
            in srgb,
            var(--nav-studio-green) 7%,
            transparent
        );
        box-shadow: 0 0 18px #00c85322;
    }

    nav.offline-nav-editing .dropdown-btn {
        cursor: grab;
    }

    nav.offline-nav-editing .dropdown-btn:active {
        cursor: grabbing;
    }

    nav.offline-nav-editing .dropdown-menu {
        min-width: 150px;
        min-height: 45px;
        border: 1px dashed var(--nav-studio-accent);
        border-radius: 11px;
        padding: 9px;
        background: var(--panel, #e9f4ff);
        box-shadow: 0 8px 25px #0002;
        transition:
            background .25s ease,
            border-color .25s ease,
            box-shadow .25s ease;
    }

    nav.offline-nav-editing .dropdown-menu.nav-drop-hover {
        border-color: var(--nav-studio-green);
        background: color-mix(
            in srgb,
            var(--nav-studio-green) 14%,
            var(--panel, #e9f4ff)
        );
        box-shadow: 0 0 22px #00c85333;
    }

    /* ================================================
       REMOVE BUTTONS
    ================================================ */

    .offline-nav-remove,
    .offline-nav-remove-group {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 25px;
        height: 25px;
        padding: 0;
        border: 1px solid #ffffff55;
        border-radius: 8px;
        background: linear-gradient(
            135deg,
            #c0392b,
            #f04d4d
        );
        color: white;
        font-size: 17px;
        font-weight: 700;
        line-height: 1;
        cursor: pointer;
        box-shadow: 0 3px 9px #e74c3c33;
        transition:
            transform .2s var(--nav-studio-ease),
            box-shadow .2s ease,
            background .2s ease;
    }

    .offline-nav-remove:hover,
    .offline-nav-remove-group:hover {
        transform: rotate(90deg) scale(1.12);
        box-shadow: 0 0 15px #e74c3c77;
    }

    .offline-nav-remove:active,
    .offline-nav-remove-group:active {
        transform: scale(.85);
    }

    .offline-nav-remove-group {
        position: absolute;
        top: -12px;
        right: -12px;
        z-index: 20;
    }

    .dropdown-menu .offline-nav-item {
        display: flex;
        width: 100%;
        justify-content: space-between;
        align-items: center;
    }

    /* ================================================
       DRAGGING
    ================================================ */

    .nav-being-dragged {
        opacity: .28 !important;
        filter: grayscale(1) blur(1px);
        transform: scale(.96);
    }

    .nav-drop-target {
        outline: 2px solid var(--nav-studio-green) !important;
        outline-offset: 5px;
        border-radius: 10px;
        box-shadow:
            0 0 0 5px #00c85318,
            0 0 24px #00c85355;
        animation: navTargetPulse 1.15s ease-in-out infinite;
    }

    .nav-drop-hover {
        background: color-mix(
            in srgb,
            var(--nav-studio-accent) 14%,
            transparent
        );
    }

    @keyframes navTargetPulse {
        0%, 100% {
            box-shadow:
                0 0 0 4px #00c85312,
                0 0 12px #00c85322;
        }
        50% {
            box-shadow:
                0 0 0 7px #00c85322,
                0 0 25px #00c85366;
        }
    }

    /* ================================================
       REMOVED ITEMS TRAY
    ================================================ */

    #offlineNavTray {
        position: fixed;
        z-index: 99999;
        left: 16px;
        right: 16px;
        bottom: 16px;
        max-height: 220px;
        overflow-y: auto;
        padding: 17px;
        border: 1px solid
            color-mix(in srgb,
            var(--nav-studio-accent) 50%,
            transparent);
        border-radius: 18px;

        background: var(--nav-studio-glass);
        color: var(--text, #0b1c2d);

        backdrop-filter: blur(18px) saturate(1.4);
        -webkit-backdrop-filter: blur(18px) saturate(1.4);

        box-shadow:
            0 15px 50px #0003,
            inset 0 1px 0 #ffffffaa;

        animation: offlineNavTrayIn .45s
            var(--nav-studio-ease) both;
    }

    #offlineNavTray strong {
        display: block;
        margin-bottom: 5px;
        font-size: 14px;
        letter-spacing: .3px;
    }

    #offlineNavTray p {
        margin: 0 0 12px;
        font-size: 12px;
        opacity: .7;
    }

    #offlineNavTrayItems {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
        min-height: 60px;
        padding: 9px;
        border: 1px dashed transparent;
        border-radius: 12px;
        transition:
            background .25s ease,
            border-color .25s ease,
            box-shadow .25s ease;
    }

    #offlineNavTrayItems.nav-drop-hover {
        border-color: var(--nav-studio-accent);
        background: color-mix(
            in srgb,
            var(--nav-studio-accent) 12%,
            transparent
        );
        box-shadow: inset 0 0 20px #00979d18;
    }

    #offlineNavTrayItems .offline-nav-item {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 8px 11px;
        border: 1px solid
            color-mix(in srgb,
            var(--nav-studio-accent) 40%,
            transparent);
        border-radius: 10px;
        cursor: grab;
        background: color-mix(
            in srgb,
            var(--nav-studio-accent) 9%,
            transparent
        );
        box-shadow: 0 3px 10px #0001;
        transition:
            transform .25s var(--nav-studio-ease),
            background .2s ease,
            box-shadow .2s ease;
    }

    #offlineNavTrayItems .offline-nav-item:hover {
        transform: translateY(-3px);
        background: color-mix(
            in srgb,
            var(--nav-studio-accent) 18%,
            transparent
        );
        box-shadow: 0 7px 18px #0002;
    }

    #offlineNavTrayItems a {
        cursor: grab;
    }

    /* ================================================
       TRAY ANIMATIONS
    ================================================ */

    @keyframes offlineNavTrayIn {
        from {
            opacity: 0;
            transform: translateY(35px) scale(.96);
            filter: blur(8px);
        }
        to {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
        }
    }

    @keyframes offlineNavTrayOut {
        from {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
        }
        to {
            opacity: 0;
            transform: translateY(35px) scale(.96);
            filter: blur(8px);
        }
    }

    /* ================================================
       NAVIGATION ITEM ENTRANCE
    ================================================ */

    nav.offline-nav-editing .offline-nav-item {
        animation: navItemEnter .35s
            var(--nav-studio-ease) both;
    }

    @keyframes navItemEnter {
        from {
            opacity: 0;
            transform: translateY(8px) scale(.97);
        }
        to {
            opacity: 1;
            transform: translateY(0) scale(1);
        }
    }

    /* ================================================
       ACCESSIBILITY
    ================================================ */

    @media (prefers-reduced-motion: reduce) {
        *,
        *::before,
        *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
            scroll-behavior: auto !important;
        }
    }

    @media (max-width: 700px) {
        #offlineNavTray {
            left: 8px;
            right: 8px;
            bottom: 8px;
            max-height: 180px;
            padding: 12px;
        }

        nav.offline-nav-editing .offline-nav-item {
            gap: 4px;
        }

        .offline-nav-remove,
        .offline-nav-remove-group {
            width: 23px;
            height: 23px;
        }
    }

    `;

    document.head.appendChild(style);
}

/* =========================================================
   REMOVED ITEMS TRAY
========================================================= */

function createOfflineNavTray() {

    let tray = document.getElementById("offlineNavTray");

    if (tray) return tray;

    tray = document.createElement("section");
    tray.id = "offlineNavTray";

    tray.innerHTML = `
        <div class="offline-nav-panel-heading">
            <div><strong>Removed items</strong><span id="offlineNavRemovedCount">0</span></div>
            <button type="button" id="offlineNavTrayClose" aria-label="Close removed items">×</button>
        </div>
        <p>Use + to add an item back, or drag it into the header.</p>
        <div id="offlineNavTrayItems"></div>
        <div id="offlineNavNewGroup">Drop here to create a group</div>
        <div class="offline-nav-panel-actions">
            <button type="button" id="offlineNavSave">Save navigation</button>
            <button type="button" id="offlineNavReset">Reset</button>
        </div>
    `;

    document.querySelector("header").appendChild(tray);

    return tray;
}


/* =========================================================
   PREPARE LINKS AND DROPDOWNS
========================================================= */

function makeOfflineNavItems(container) {

    container.querySelectorAll("a").forEach(link => {

        if (link.closest(".offline-nav-item")) return;

        const wrapper = document.createElement("span");
        wrapper.className = "offline-nav-item";
        wrapper.dataset.navItemId =
            link.dataset.navItemId || createOfflineNavId();

        link.dataset.navItemId = wrapper.dataset.navItemId;

        link.parentNode.insertBefore(wrapper, link);
        wrapper.appendChild(link);

        link.draggable = true;

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "offline-nav-remove";
        remove.textContent = "−";
        remove.title = "Remove or restore this link";
        remove.draggable = false;

        wrapper.appendChild(remove);

    });

    container.querySelectorAll(".dropdown").forEach(dropdown => {

        const button = dropdown.querySelector(":scope > .dropdown-btn");

        if (button) {
            button.draggable = true;
        }

        if (dropdown.querySelector(":scope > .offline-nav-remove-group")) {
            return;
        }

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "offline-nav-remove-group";
        remove.textContent = "−";
        remove.title = "Split this dropdown into individual links";

        dropdown.appendChild(remove);

    });

}


/* =========================================================
   CREATE A NEW DROPDOWN
========================================================= */

function createOfflineNavDropdown(firstItem, secondItem) {

    const firstLink = firstItem.querySelector("a");

    const titleText =
        firstLink?.textContent.trim() || "New Dropdown";

    const dropdown = document.createElement("div");
    dropdown.className = "dropdown";

    const button = document.createElement("button");
    button.className = "dropdown-btn";
    button.type = "button";
    button.draggable = true;

    const title = document.createElement("span");
    title.className = "dropdown-title";
    title.textContent = titleText;

    const arrow = document.createElement("span");
    arrow.className = "dropdown-arrow";
    arrow.textContent = "▾";

    button.append(title, arrow);

    button.setAttribute("onclick", "toggleDropdown(this, event)");

    const menu = document.createElement("div");
    menu.className = "dropdown-menu";
    menu.dataset.navContainerId = createOfflineNavId();

    menu.append(firstItem, secondItem);

    dropdown.append(button, menu);

    animateOfflineNavEntry(dropdown);

    return dropdown;
}


/* =========================================================
   RESTORE REMOVED ITEM TO ITS ORIGINAL POSITION
========================================================= */

function restoreOfflineNavItem(item) {

    const link = item.querySelector("a");
    const nav = getOfflineNav();

    if (!link || !nav) return false;

    const containerId = link.dataset.navOriginContainer;

    let container = null;

    if (containerId === "main-navigation") {
        container = nav;
    } else {

        container = Array.from(
            nav.querySelectorAll("[data-nav-container-id]")
        ).find(element =>
            element.dataset.navContainerId === containerId
        );

    }

    // Original dropdown may have been deleted.
    // In that case restore it to the main navigation.
    if (!container) {
        container = nav;
    }

    const previousId = link.dataset.navOriginPrevious;
    const nextId = link.dataset.navOriginNext;

    const findItem = id => {

        if (!id) return null;

        return Array.from(
            nav.querySelectorAll(".offline-nav-item")
        ).find(wrapper => wrapper.dataset.navItemId === id);

    };

    const previous = findItem(previousId);
    const next = findItem(nextId);

    animateOfflineNavChange(() => {

        if (next && next.parentElement === container) {
            container.insertBefore(item, next);
        }

        else if (previous && previous.parentElement === container) {
            container.insertBefore(item, previous.nextSibling);
        }

        else {
            const index = Number(link.dataset.navOriginIndex);

            const children = Array.from(container.children);
            const target = children[index];

            if (target) {
                container.insertBefore(item, target);
            } else {
                container.appendChild(item);
            }
        }

    });

    delete link.dataset.navOriginContainer;
    delete link.dataset.navOriginIndex;
    delete link.dataset.navOriginPrevious;
    delete link.dataset.navOriginNext;

    return true;
}


/* =========================================================
   DRAG AND DROP HELPERS
========================================================= */

function getOfflineNavDragItem(target) {

    if (!(target instanceof Element)) return null;

    if (target.closest(".offline-nav-remove, .offline-nav-remove-group")) {
        return null;
    }

    // Dragging a dropdown handle moves the whole dropdown.
    const dropdownButton = target.closest(".dropdown-btn");

    if (dropdownButton && offlineNavEditing) {
        return dropdownButton.closest(".dropdown");
    }

    // Dragging a link moves only that link.
    const link = target.closest(".offline-nav-item a");

    if (link) {
        return link.closest(".offline-nav-item");
    }

    return target.closest(".offline-nav-item");
}

function getOfflineNavDropTarget(target) {

    if (!(target instanceof Element)) return null;

    const item = target.closest(".offline-nav-item");

    if (item) return item;

    const dropdown = target.closest(".dropdown");

    if (dropdown) return dropdown;

    const spacer = target.closest(".nav-spacer");

    if (spacer) return spacer;

    return null;
}

function getOfflineNavDropSide(event, target) {

    const rect = target.getBoundingClientRect();

    const horizontal =
        target.parentElement === getOfflineNav() ||
        target.classList.contains("nav-spacer");

    const position = horizontal
        ? (event.clientX - rect.left) / Math.max(rect.width, 1)
        : (event.clientY - rect.top) / Math.max(rect.height, 1);

    return position < 0.5 ? "before" : "after";
}

function isOfflineNavTopLevel(item) {

    const nav = getOfflineNav();

    return item?.parentElement === nav;
}

function finishOfflineNavDrag() {

    document.querySelectorAll(
        ".nav-being-dragged, .nav-drop-target, .nav-drop-hover"
    ).forEach(element => {
        element.classList.remove(
            "nav-being-dragged",
            "nav-drop-target",
            "nav-drop-hover"
        );
    });

    offlineNavDragged = null;
    offlineNavDragSource = null;

}


/* =========================================================
   MAIN DRAG AND DROP ENGINE
========================================================= */

function bindOfflineNavDragEvents(container) {

    if (container.dataset.navDragBound === "true") return;

    container.dataset.navDragBound = "true";

    container.addEventListener("dragstart", event => {

        if (!offlineNavEditing) return;

        const item = getOfflineNavDragItem(event.target);

        if (!item) {
            event.preventDefault();
            return;
        }

        offlineNavDragged = item;
        offlineNavDragSource = item.parentElement;

        if (item.classList.contains("offline-nav-item")) {
            rememberOfflineNavOrigin(item);
        }

        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", "offline-navigation");

        requestAnimationFrame(() => {
            item.classList.add("nav-being-dragged");
        });

    });

    container.addEventListener("dragover", event => {

        if (!offlineNavEditing || !offlineNavDragged) return;

        event.preventDefault();
        event.dataTransfer.dropEffect = "move";

        const menu = event.target.closest(".dropdown-menu");

        if (menu) {
            menu.classList.add("nav-drop-hover");
        }

        if (container.id === "offlineNavTrayItems") {
            container.classList.add("nav-drop-hover");
        }

    });

    container.addEventListener("dragleave", event => {

        if (!container.contains(event.relatedTarget)) {
            container.classList.remove("nav-drop-hover");
        }

    });

    container.addEventListener("drop", event => {

        if (!offlineNavEditing || !offlineNavDragged) return;

        event.preventDefault();

        const dragged = offlineNavDragged;
        const nav = getOfflineNav();
        const tray = getOfflineNavTray();

        /* -----------------------------------------
           DROP INTO REMOVED ITEMS
        ----------------------------------------- */

        if (container === tray) {

            if (dragged.matches(".offline-nav-item, .dropdown")) {

                animateOfflineNavChange(() => {
                    tray.appendChild(dragged);
                });

            }

            finishOfflineNavDrag();
            return;
        }

        /* -----------------------------------------
           DROP INTO A DROPDOWN MENU
        ----------------------------------------- */

        const targetMenu = event.target.closest(".dropdown-menu");

        if (targetMenu) {

            // Don't put whole dropdowns inside other dropdowns.
            if (dragged.classList.contains("dropdown")) {
                finishOfflineNavDrag();
                return;
            }

            if (targetMenu.contains(dragged)) {
                finishOfflineNavDrag();
                return;
            }

            const targetItem = event.target.closest(".offline-nav-item");

            animateOfflineNavChange(() => {

                if (targetItem && targetItem !== dragged) {

                    const side = getOfflineNavDropSide(event, targetItem);

                    targetMenu.insertBefore(
                        dragged,
                        side === "before"
                            ? targetItem
                            : targetItem.nextSibling
                    );

                } else {
                    targetMenu.appendChild(dragged);
                }

            });

            finishOfflineNavDrag();
            return;
        }

        /* -----------------------------------------
           DROP ON ANOTHER ITEM
        ----------------------------------------- */

        const target = getOfflineNavDropTarget(event.target);

        if (target && target !== dragged) {

            const draggedIsLink =
                dragged.classList.contains("offline-nav-item");

            const targetIsLink =
                target.classList.contains("offline-nav-item");

            const bothTopLevel =
                draggedIsLink &&
                targetIsLink &&
                isOfflineNavTopLevel(dragged) &&
                isOfflineNavTopLevel(target);

            const side = getOfflineNavDropSide(event, target);

            /* Create dropdown from two top-level links.
               Center = create dropdown.
               Edges = reorder links. */

            if (bothTopLevel && side === "after") {

                const rect = target.getBoundingClientRect();
                const ratio =
                    (event.clientX - rect.left) / Math.max(rect.width, 1);

                if (ratio >= 0.28 && ratio <= 0.72) {

                    animateOfflineNavChange(() => {

                        const marker = document.createComment("dropdown position");
                        target.before(marker);
                        const dropdown = createOfflineNavDropdown(target, dragged);
                        marker.replaceWith(dropdown);

                    });

                    finishOfflineNavDrag();
                    return;
                }

            }

            /* Add link to an existing dropdown by dropping
               directly onto its dropdown button. */

            if (target.classList.contains("dropdown") && draggedIsLink) {

                const menu = target.querySelector(":scope > .dropdown-menu");

                if (menu) {

                    animateOfflineNavChange(() => {
                        menu.appendChild(dragged);
                    });

                    finishOfflineNavDrag();
                    return;
                }

            }

            /* Normal before/after movement */

            animateOfflineNavChange(() => {

                const destination = target.parentElement;

                destination.insertBefore(
                    dragged,
                    side === "before"
                        ? target
                        : target.nextSibling
                );

            });

            finishOfflineNavDrag();
            return;
        }

        /* -----------------------------------------
           DROP ON A SPACER
        ----------------------------------------- */

        const spacer = event.target.closest(".nav-spacer");

        if (spacer && container === nav) {

            const side = getOfflineNavDropSide(event, spacer);

            animateOfflineNavChange(() => {

                nav.insertBefore(
                    dragged,
                    side === "before"
                        ? spacer
                        : spacer.nextSibling
                );

            });

            finishOfflineNavDrag();
            return;
        }

        /* -----------------------------------------
           DROP ON EMPTY NAVIGATION SPACE
        ----------------------------------------- */

        if (container === nav && event.target === nav) {

            animateOfflineNavChange(() => {
                nav.appendChild(dragged);
            });

        }

        finishOfflineNavDrag();

    });

}


/* =========================================================
   REMOVE / RESTORE BUTTONS
========================================================= */

function handleOfflineNavEditorClick(event) {

    if (!offlineNavEditing) return;

    const link = event.target.closest(".offline-nav-item a");
    if (link) event.preventDefault();

    const removeLink = event.target.closest(".offline-nav-remove");

    if (removeLink) {

        event.preventDefault();
        event.stopPropagation();

        const item = removeLink.closest(".offline-nav-item");
        const tray = getOfflineNavTray();

        if (!item || !tray) return;

        if (item.parentElement === tray) {

            restoreOfflineNavItem(item);

        } else {

            rememberOfflineNavOrigin(item);

            animateOfflineNavChange(() => {
                tray.appendChild(item);
            });

        }

        return;
    }

    const removeGroup = event.target.closest(".offline-nav-remove-group");
    if (!removeGroup) return;
    event.preventDefault();
    event.stopPropagation();

    const dropdown = removeGroup.closest(".dropdown");
    const nav = getOfflineNav();
    const tray = getOfflineNavTray();
    if (!dropdown || !nav || !tray) return;

    // A removed dropdown keeps its links together until it is added back.
    animateOfflineNavChange(() => {
        (dropdown.parentElement === tray ? nav : tray).append(dropdown);
    });

}


/* =========================================================
   NAVIGATION GROUPS AND KEYBOARD EDITING
   Spacers define groups. Each group can contain any number of links or menus.
========================================================= */

let offlineNavStudio = null;

function initializeOfflineNavStudio(nav, tray) {
    const removed = getOfflineNavTray();
    const toggle = document.createElement("button");
    toggle.id = "offlineNavTrayToggle";
    toggle.type = "button";
    toggle.setAttribute("aria-controls", "offlineNavTray");
    document.body.append(toggle);
    const studio = { cleanup: null, observer: null };
    offlineNavStudio = studio;
    let drag = null;
    let highlight = null;
    let suppressClick = false;
    const setOpen = open => {
        document.body.classList.toggle("offline-nav-panel-open", open);
        tray.dataset.open = String(open);
        toggle.setAttribute("aria-expanded", String(open));
    };
    const refresh = () => {
        const items = Array.from(removed.children).filter(item => item.matches(".offline-nav-item, .dropdown"));
        const title = tray.querySelector("#offlineNavRemovedCount");
        const count = String(items.length);
        if (title.textContent !== count) title.textContent = count;
        toggle.textContent = "Removed items (" + count + ")";
        for (const item of [...nav.querySelectorAll(".offline-nav-item, .dropdown"), ...items]) {
            const button = item.querySelector(":scope > .offline-nav-remove, :scope > .offline-nav-remove-group");
            if (!button) continue;
            const restoring = removed.contains(item);
            const symbol = restoring ? "+" : "−";
            if (button.textContent !== symbol) button.textContent = symbol;
            button.title = restoring ? "Add to navigation" : "Remove from navigation";
            button.setAttribute("aria-label", button.title);
            const handle = item.querySelector(":scope > a, :scope > .dropdown-btn");
            if (handle) handle.draggable = false;
        }
    };
    function clearTarget() {
        highlight?.classList.remove("nav-studio-before", "nav-studio-after", "nav-studio-inside");
        highlight = null;
    }
    function targetAt(x, y) {
        const hit = document.elementFromPoint(x, y);
        if (!hit) return null;
        if (hit.closest("#offlineNavNewGroup")) return { mode: "group", element: tray.querySelector("#offlineNavNewGroup") };
        if (removed.contains(hit)) return { mode: "remove", element: removed };
        if (!nav.contains(hit)) return null;
        const menu = hit.closest(".dropdown-menu");
        if (menu) {
            if (drag.item.classList.contains("dropdown")) return null;
            const item = hit.closest(".offline-nav-item");
            const side = item && item !== drag.item ? getOfflineNavDropSide({ clientX: x, clientY: y }, item) : "after";
            return { mode: item && item !== drag.item ? side : "append", element: item || menu, parent: menu, item };
        }
        const item = getOfflineNavDropTarget(hit);
        if (!item || item === drag.item || drag.item.contains(item)) return null;
        if (item.classList.contains("nav-spacer")) return { mode: "after", element: item, parent: nav, item };
        const rect = item.getBoundingClientRect();
        const ratio = (x - rect.left) / Math.max(rect.width, 1);
        if (ratio >= .3 && ratio <= .7 && drag.item.classList.contains("offline-nav-item")) {
            if (item.classList.contains("dropdown")) return { mode: "menu", element: item, item };
            if (item.classList.contains("offline-nav-item") && item.parentElement === nav)
                return { mode: "dropdown", element: item, item };
        }
        return { mode: ratio < .5 ? "before" : "after", element: item, parent: item.parentElement, item };
    }
    function applyDrop(item, target) {
        if (!target) return;
        animateOfflineNavChange(() => {
            if (target.mode === "remove") {
                if (item.classList.contains("offline-nav-item")) rememberOfflineNavOrigin(item);
                removed.append(item);
            } else if (target.mode === "group") {
                const spacer = document.createElement("span");
                spacer.className = "nav-spacer";
                spacer.setAttribute("aria-hidden", "true");
                nav.append(spacer, item);
            } else if (target.mode === "menu") {
                target.item.querySelector(":scope > .dropdown-menu")?.append(item);
            } else if (target.mode === "dropdown") {
                const marker = document.createComment("dropdown position");
                target.item.before(marker);
                const dropdown = createOfflineNavDropdown(target.item, item);
                marker.replaceWith(dropdown);
            } else if (target.parent && !item.contains(target.parent)) {
                const before = target.mode === "before" ? target.item :
                    target.mode === "after" ? target.item?.nextSibling : null;
                if (before !== item) target.parent.insertBefore(item, before || null);
            }
        });
        makeOfflineNavItems(nav);
        makeOfflineNavItems(removed);
        refresh();
    }
    function down(event) {
        if (event.button !== 0 || event.target.closest("button:not(.dropdown-btn), .offline-nav-remove, .offline-nav-remove-group")) return;
        if (!nav.contains(event.target) && !removed.contains(event.target)) return;
        const item = getOfflineNavDragItem(event.target);
        if (!item) return;
        drag = { id: event.pointerId, item, x: event.clientX, y: event.clientY, handle: event.target.closest("a, .dropdown-btn"), ghost: null };
    }
    function move(event) {
        if (!drag || drag.id !== event.pointerId) return;
        if (!drag.ghost && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 7) return;
        if (!drag.ghost) {
            drag.ghost = document.createElement("div");
            drag.ghost.className = "nav-studio-drag-ghost";
            const title = drag.item.querySelector(":scope > a, :scope > .dropdown-btn .dropdown-title, :scope > .dropdown-btn > span");
            drag.ghost.textContent = title?.textContent.trim() || "Navigation item";
            document.body.append(drag.ghost);
            drag.handle?.setPointerCapture?.(event.pointerId);
            drag.item.classList.add("nav-being-dragged");
        }
        event.preventDefault();
        drag.ghost.style.left = event.clientX + 12 + "px";
        drag.ghost.style.top = event.clientY + 12 + "px";
        if (document.elementFromPoint(event.clientX, event.clientY) === toggle) setOpen(true);
        clearTarget();
        const target = targetAt(event.clientX, event.clientY);
        if (target) {
            highlight = target.element;
            highlight.classList.add("nav-studio-" + (["before", "after"].includes(target.mode) ? target.mode : "inside"));
        }
    }
    function end(event, cancelled = false) {
        if (!drag || drag.id !== event.pointerId) return;
        const current = drag;
        const target = current.ghost && !cancelled ? targetAt(event.clientX, event.clientY) : null;
        drag = null;
        clearTarget();
        current.ghost?.remove();
        current.item.classList.remove("nav-being-dragged");
        if (!current.ghost) return;
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 0);
        if (target) applyDrop(current.item, target);
    }
    const up = event => end(event);
    const cancel = event => end(event, true);
    const click = event => {
        if (suppressClick) { event.preventDefault(); event.stopImmediatePropagation(); }
    };
    const nativeDrag = event => {
        if (nav.contains(event.target) || removed.contains(event.target)) event.preventDefault();
    };
    const key = event => {
        if (event.key !== "Escape") return;
        if (drag) {
            drag.ghost?.remove();
            drag.item.classList.remove("nav-being-dragged");
            drag = null;
            clearTarget();
        } else if (window.matchMedia("(max-width: 800px)").matches) setOpen(false);
    };
    toggle.addEventListener("click", () => setOpen(tray.dataset.open !== "true"));
    tray.querySelector("#offlineNavTrayClose").addEventListener("click", () => setOpen(false));
    tray.querySelector("#offlineNavSave").addEventListener("click", saveOfflineNavigation);
    tray.querySelector("#offlineNavReset").addEventListener("click", resetOfflineNavigation);
    document.addEventListener("pointerdown", down);
    document.addEventListener("pointermove", move, { passive: false });
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", cancel);
    document.addEventListener("click", click, true);
    document.addEventListener("dragstart", nativeDrag, true);
    document.addEventListener("keydown", key);
    document.body.classList.add("offline-nav-mode");
    setOpen(!window.matchMedia("(max-width: 800px)").matches);
    studio.observer = new MutationObserver(refresh);
    studio.observer.observe(nav, { childList: true, subtree: true });
    studio.observer.observe(removed, { childList: true, subtree: true });
    studio.cleanup = () => {
        drag?.ghost?.remove();
        drag?.item.classList.remove("nav-being-dragged");
        clearTarget();
        toggle.remove();
        document.body.classList.remove("offline-nav-mode", "offline-nav-panel-open");
        document.removeEventListener("pointerdown", down);
        document.removeEventListener("pointermove", move);
        document.removeEventListener("pointerup", up);
        document.removeEventListener("pointercancel", cancel);
        document.removeEventListener("click", click, true);
        document.removeEventListener("dragstart", nativeDrag, true);
        document.removeEventListener("keydown", key);
    };
    refresh();
}

function disposeOfflineNavStudio() {
    offlineNavStudio?.observer?.disconnect();
    offlineNavStudio?.cleanup?.();
    offlineNavStudio = null;
}

// Closed menus must stay out of keyboard navigation. Escape returns focus to the button.
document.addEventListener("keydown", event => {
    const button = event.target.closest?.(".dropdown-btn");
    const dropdown = event.target.closest?.(".dropdown.open");
    if (event.key === "Escape" && dropdown) {
        event.preventDefault();
        const toggle = dropdown.querySelector(":scope > .dropdown-btn");
        selectLink(toggle);
        toggle?.focus();
    } else if (button && event.key === "ArrowDown") {
        event.preventDefault();
        if (!button.closest(".dropdown")?.classList.contains("open")) toggleDropdown(button, event);
        button.closest(".dropdown")?.querySelector(".dropdown-menu a")?.focus();
    } else if (button && event.key === "ArrowUp") {
        event.preventDefault();
        if (!button.closest(".dropdown")?.classList.contains("open")) toggleDropdown(button, event);
        Array.from(button.closest(".dropdown")?.querySelectorAll(".dropdown-menu a:not([aria-disabled='true'])") || []).at(-1)?.focus();
    } else if (dropdown && ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
        const links = Array.from(dropdown.querySelectorAll(".dropdown-menu a:not([aria-disabled='true'])"));
        if (!links.length) return;
        event.preventDefault();
        const index = links.indexOf(event.target);
        const next = event.key === "Home" ? 0 : event.key === "End" ? links.length - 1 :
            (index + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
        links[next]?.focus();
    }
});

/* =========================================================
   EDITOR START
========================================================= */

function openOfflineNavCustomizer() {

    if (!isOfflineFeatureRestricted()) {
        alert("Navigation editing is available in Offline Workspace.");
        return;
    }

    const nav = getOfflineNav();

    if (!nav || offlineNavEditing) return;

    addOfflineNavEditorStyles();

    if (offlineNavBaseHTML === null) {
        offlineNavBaseHTML = nav.innerHTML;
    }

    prepareOfflineNavContainers(nav);

    offlineNavEditing = true;
    offlineNavCurrent = nav;

    nav.classList.add("offline-nav-editing");

    const saveButton = document.getElementById("saveOfflineNavigation");
    const resetButton = document.getElementById("resetOfflineNavigation");

    if (saveButton) saveButton.hidden = false;
    if (resetButton) resetButton.hidden = false;

    const tray = createOfflineNavTray();
    const trayItems = getOfflineNavTray();

    const saved = getOfflineNavSavedData();

    trayItems.innerHTML = saved?.droppedHTML || "";

    makeOfflineNavItems(nav);
    makeOfflineNavItems(trayItems);


    if (!offlineNavEventsReady) {

        document.addEventListener(
            "click",
            handleOfflineNavEditorClick,
            true
        );

        offlineNavEventsReady = true;

    }

    document.querySelectorAll(".menu-dropdown").forEach(menu => {
        menu.classList.remove("open");
    });

    document.querySelectorAll(".menu-toggle").forEach(button => {
        button.setAttribute("aria-expanded", "false");
    });


    animateOfflineNavEntry(tray);
    initializeOfflineNavStudio(nav, tray);
}


/* =========================================================
   CLEAN HTML BEFORE SAVING
========================================================= */

function cleanOfflineNavHTML(container) {

    const clone = container.cloneNode(true);

    clone.querySelectorAll(
        ".offline-nav-remove, .offline-nav-remove-group, .offline-nav-new-group"
    ).forEach(button => button.remove());

    clone.querySelectorAll(".offline-nav-item").forEach(wrapper => {
        wrapper.replaceWith(...wrapper.childNodes);
    });

    clone.querySelectorAll("[draggable]").forEach(element => {
        element.removeAttribute("draggable");
    });

    clone.querySelectorAll(".open").forEach(element => {
        element.classList.remove("open");
    });

    clone.querySelectorAll(".nav-drop-hover").forEach(element => {
        element.classList.remove("nav-drop-hover");
    });

    clone.classList.remove("offline-nav-editing");

    return clone.innerHTML;
}


/* =========================================================
   CLOSE EDITOR
========================================================= */

function closeOfflineNavEditor() {

    disposeOfflineNavStudio();

    const nav = getOfflineNav();

    nav?.classList.remove("offline-nav-editing");

    document.getElementById("offlineNavTray")?.remove();

    const saveButton = document.getElementById("saveOfflineNavigation");
    const resetButton = document.getElementById("resetOfflineNavigation");

    if (saveButton) saveButton.hidden = true;
    if (resetButton) resetButton.hidden = true;

    finishOfflineNavDrag();

    offlineNavEditing = false;

}


/* =========================================================
   SAVE NAVIGATION
========================================================= */

function saveOfflineNavigation() {

    if (!offlineNavEditing) return;

    const nav = getOfflineNav();
    const tray = getOfflineNavTray();

    if (!nav || !tray) return;

    const savedData = {
        version: OFFLINE_NAV_VERSION,
        navHTML: cleanOfflineNavHTML(nav),
        droppedHTML: cleanOfflineNavHTML(tray)
    };

    try {

        localStorage.setItem(
            OFFLINE_NAV_KEY,
            JSON.stringify(savedData)
        );

    } catch (error) {

        console.error("[Navigation] Save failed:", error);
        showPopup("Could not save navigation");
        return;

    }

    nav.innerHTML = savedData.navHTML;

    closeOfflineNavEditor();

    showPopup("Navigation saved");

}


/* =========================================================
   RESET NAVIGATION
========================================================= */

function resetOfflineNavigation() {

    if (!offlineNavEditing) return;

    const nav = getOfflineNav();

    if (!nav || offlineNavBaseHTML === null) return;

    const confirmed = confirm(
        "Restore the original navigation?\n\n" +
        "Your custom navigation and removed items will be discarded."
    );

    if (!confirmed) return;

    localStorage.removeItem(OFFLINE_NAV_KEY);

    nav.innerHTML = offlineNavBaseHTML;

    closeOfflineNavEditor();

    showPopup("Original navigation restored");

}


/* =========================================================
   APPLY SAVED NAVIGATION
========================================================= */

function applyOfflineNavigation() {

    const nav = getOfflineNav();

    if (!nav) return;

    if (offlineNavBaseHTML === null) {
        offlineNavBaseHTML = nav.innerHTML;
    }

    if (offlineNavEditing) return;

    if (isOfflineFeatureRestricted()) {

        const saved = getOfflineNavSavedData();

        if (saved?.navHTML) {
            nav.innerHTML = saved.navHTML;
        }

    } else {

        nav.innerHTML = offlineNavBaseHTML;

    }

}

window.addEventListener("arduinoAccountLoaded", () => {
    applyOfflineNavigation();
});


/* =========================================================
   WORKSPACE STATE CHANGES
========================================================= */

window.addEventListener("workspace-state-changed", () => {

    if (!isOfflineFeatureRestricted() && offlineNavEditing) {

        // Discard unsaved changes when leaving Workspace.
        closeOfflineNavEditor();

    }

    requestAnimationFrame(() => {
        applyOfflineNavigation();
    });

});


/* =========================================================
   DYNAMIC HEADER INITIALIZATION
========================================================= */

function initializeOfflineNavigation() {

    const nav = getOfflineNav();

    if (!nav || nav === offlineNavCurrent) return;

    offlineNavCurrent = nav;

    // Capture the real, original header only once.
    if (offlineNavBaseHTML === null) {
        offlineNavBaseHTML = nav.innerHTML;
    }

    applyOfflineNavigation();

}

const offlineNavObserver = new MutationObserver(() => {
    initializeOfflineNavigation();
});

offlineNavObserver.observe(document.documentElement, {
    childList: true,
    subtree: true
});

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeOfflineNavigation,
        { once: true }
    );

} else {

    initializeOfflineNavigation();

}

window.addEventListener("load", initializeOfflineNavigation);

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

    navigator.serviceWorker.register(new URL("service-worker.js", GUIDE_ROOT_URL), { updateViaCache: "none" })
        .then(registration => {

            console.log("[Offline] Service Worker registered.");

            registration.update();

        })
        .catch(error => {

            console.error("[Offline] Registration failed:", error);

        });

}

window.addEventListener("load", initializeOfflineSystem);




