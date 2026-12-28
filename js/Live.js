/* FILE MAP: renderWorkspaceCounter and updateCounter paint presence; startLivePresence initializes Firebase; syncLivePresence tracks online/workspace state. */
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
        import("https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js")
        ]);
    const { initializeApp } = sdk0;
    const { getDatabase, ref, onValue, set, remove, onDisconnect, goOffline, goOnline } = sdk1;
    const { getAuth, onAuthStateChanged, signInAnonymously } = sdk2;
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



/* ================= INITIALIZATION ================= */

const app = initializeApp(firebaseConfig);

const db = getDatabase(app);
        liveDatabase = db; liveGoOffline = goOffline; liveGoOnline = goOnline;
const auth = getAuth(app);
window.firebaseDebug = function () {
    return {
        workspace: localStorage.getItem("workspace"),
        mode: localStorage.getItem("workspaceMode"),
        user: auth.currentUser?.uid || "NOT SIGNED IN",
        connected: firebaseConnected,
        presence: currentPresence
    };
};

/* ================= DATABASE REFERENCES ================= */

const onlineUsersRef = ref(db, "onlineUsers");
const workspaceUsersRef = ref(db, "workspaceUsers");
const connectionRef = ref(db, ".info/connected");

let currentUser = null;
let firebaseConnected = false;
let currentPresence = null;


/* ================= COUNTER DISPLAY ================= */

function updateCounter(elementId, value) {

    const element = document.getElementById(elementId);

    if (element) {
        element.textContent = value;
    }

}


/* ================= ONLINE COUNT ================= */

onValue(onlineUsersRef, (snapshot) => {

    const data = snapshot.val();

    const count = data
        ? Object.values(data).filter(isOnline => isOnline === true).length
        : 0;

    updateCounter("onlineCount", count);

});


/* ================= WORKSPACE COUNT ================= */

onValue(workspaceUsersRef, (snapshot) => {

    const data = snapshot.val();

    const count = data
        ? Object.values(data).filter(isOnline => isOnline === true).length
        : 0;

    updateCounter("workspaceCount", count);

});


/* ================= PRESENCE MANAGEMENT ================= */

function syncLivePresence() {

    if (!currentUser || !firebaseConnected) return;

    const userId = currentUser.uid;

    const onlineRef = ref(db, "onlineUsers/" + userId);
    const workspaceRef = ref(db, "workspaceUsers/" + userId);

    const workspaceEnabled =
        localStorage.getItem("workspace") === "on";

    const desiredPresence = workspaceEnabled
        ? "workspace"
        : "online";

    if (currentPresence === desiredPresence) return;

    currentPresence = desiredPresence;

    const targetRef = desiredPresence === "workspace"
        ? workspaceRef
        : onlineRef;

    const oldRef = desiredPresence === "workspace"
        ? onlineRef
        : workspaceRef;

    remove(oldRef)
        .then(() => set(targetRef, true))
        .catch(error => {

            currentPresence = null;

            console.error("Presence sync error:", error);

        });

}



/* ================= CONNECTION DETECTION ================= */

onValue(connectionRef, async (snapshot) => {

    firebaseConnected = snapshot.val() === true;

    currentPresence = null;

    if (!firebaseConnected || !currentUser) return;

    const userId = currentUser.uid;

    const onlineRef = ref(db, "onlineUsers/" + userId);
    const workspaceRef = ref(db, "workspaceUsers/" + userId);

    try {

        // Register disconnect cleanup BEFORE writing presence
        await onDisconnect(onlineRef).remove();
        await onDisconnect(workspaceRef).remove();

        syncLivePresence();

    } catch (error) {

        console.error("Presence setup error:", error);

    }

});


/* ================= AUTHENTICATION ================= */

onAuthStateChanged(auth, async (user) => {

    if (!user) {

        try {

            await signInAnonymously(auth);

            console.log("Anonymous Firebase login successful");

        } catch (error) {

            console.error("Anonymous login failed:", error);

        }

        return;
    }

    currentUser = user;
    currentPresence = null;

    console.log("Live counter user:", user.uid);

    syncLivePresence();

});


/* ================= WORKSPACE STATE CHANGES ================= */

// Called whenever Workspace changes state
window.addEventListener("workspace-state-changed", () => {
    currentPresence = null;
    if (localStorage.getItem("workspace") !== "on") syncLivePresence();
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

/* END FILE: root live presence module */
