/* FILE MAP: initializeImageZoom handles image overlays; renderWorkspaceCounter and startLivePresence manage the local status and online count. */
/* ================= IMAGE ZOOM ================= */

function initializeImageZoom() {

        const overlay =
            document.getElementById(
                "zoomOverlay"
            );

        const overlayImg =
            document.getElementById(
                "zoomImg"
            );

        /*
         * Some pages may not contain
         * the image zoom elements.
         *
         * Do not let that break Live.js.
         */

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


if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initializeImageZoom, { once: true });
else initializeImageZoom();

let liveStartPromise = null;
let liveStarted = false;
let liveDatabase = null;
let liveGoOffline = null;
let liveGoOnline = null;

function renderWorkspaceCounter() {
    const counter = document.getElementById("liveCounter");
    if (!counter) return;

    const workspaceEnabled = localStorage.getItem("workspace") === "on";
    counter.classList.toggle("workspace-mode", workspaceEnabled);

    if (workspaceEnabled) {
        if (!counter.dataset.onlineMarkup) counter.dataset.onlineMarkup = counter.innerHTML;
        const dot = counter.querySelector(".dot, .live-dot")?.outerHTML || "<span class=\"live-dot\"></span>";
        counter.innerHTML = dot + "<span class=\"workspace-live-label\">Workspace 1</span>";
    } else if (counter.dataset.onlineMarkup) {
        counter.innerHTML = counter.dataset.onlineMarkup;
        delete counter.dataset.onlineMarkup;
    }
}

renderWorkspaceCounter();
window.addEventListener("workspace-state-changed", renderWorkspaceCounter);
window.addEventListener("storage", event => {
    if (event.key === "workspace" || event.key === "workspaceMode") renderWorkspaceCounter();
});

async function startLivePresence() {
    if (liveStarted || !navigator.onLine || localStorage.getItem("workspace") === "on") return;
    if (liveStartPromise) return liveStartPromise;
    liveStartPromise = (async () => {
        const [sdk0, sdk1, sdk2] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/12.8.0/firebase-database.js"),
        import("https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js"),
        ]);
    const { initializeApp } = sdk0;
    const { getDatabase, ref, onValue, set, onDisconnect, goOffline, goOnline } = sdk1;
    const { getAuth, onAuthStateChanged } = sdk2;
/* ================= FIREBASE CONFIG ================= */

const firebaseConfig = {
    apiKey: "AIzaSyCVq2PWrDMXTsG4GdceE4tUvTYeRYsul1Q",
    authDomain: "arduino-guideg.firebaseapp.com",
    databaseURL: "https://arduino-guideg-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "arduino-guideg",
    storageBucket: "arduino-guideg.firebasestorage.app",
    messagingSenderId: "146740789054",
    appId: "1:146740789054:web:069f11c6f6aa314b5af66f",
    measurementId: "G-V3ZB157P0R"
};

/* ================= INIT ================= */

const app = initializeApp(firebaseConfig);

const db = getDatabase(app);
        liveDatabase = db; liveGoOffline = goOffline; liveGoOnline = goOnline;
const auth = getAuth(app);

/* ================= LIVE COUNTER ================= */

const usersRef =
    ref(db, "onlineUsers");

onAuthStateChanged(auth, (user) => {

    if (!user) {
        console.log(
            "Live counter: no Firebase user signed in."
        );
        return;
    }

    const userId = user.uid;

    const userRef =
        ref(db, "onlineUsers/" + userId);

    /* mark online */

    set(userRef, true)
        .then(() => {

            console.log(
                "Live counter: user online:",
                userId
            );

        })
        .catch((error) => {

            console.error(
                "Live counter: could not mark user online:",
                error
            );

        });

    /* remove automatically when connection closes */

    onDisconnect(userRef)
        .remove()
        .then(() => {

            console.log(
                "Live counter: disconnect handler registered."
            );

        })
        .catch((error) => {

            console.error(
                "Live counter: could not register disconnect:",
                error
            );

        });
});

/* ================= UPDATE COUNT ================= */

onValue(usersRef, (snapshot) => {

    const data =
        snapshot.val();

    const count =
        data
        ? Object.keys(data).length
        : 0;

    const counter =
        document.getElementById("onlineCount");

    if (counter) {
        counter.textContent =
            count;
    }

});

        liveStarted = true;
    })().catch(error => {
        liveStartPromise = null;
        console.warn("[Live] Online presence is unavailable.", error);
    });
    return liveStartPromise;
}

window.addEventListener("online", startLivePresence);
window.addEventListener("workspace-state-changed", () => {
    if (localStorage.getItem("workspace") === "on") liveGoOffline?.(liveDatabase);
    else { liveGoOnline?.(liveDatabase); startLivePresence(); }
});
startLivePresence();

/* END FILE: ESP32 live presence module */
