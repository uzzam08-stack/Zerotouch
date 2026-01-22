/**
 * GESTURA - FINAL STABLE BUILD (Anti-Spam Edition)
 * Fix: Stops Voice Engine from looping if permission is denied.
 * Fix: Explicitly requires user interaction to start Voice.
 */

console.log("Gestura: System Online 🟢");

// --- 1. GOOGLE BLOCKER ---
if (window.location.hostname.includes("google.com") || window.location.hostname.includes("youtube.com")) {
    console.log("Gestura: Stopped (Security Guard)");
    throw new Error("Gestura Safe Stop");
}

// --- 2. CONFIGURATION ---
const CONFIG = {
    COOLDOWN_NAV: 1000,
    COOLDOWN_VIDEO: 1200,
    DRAW_DELAY: 400,
    WIPE_DELAY: 800,
    SMOOTH_HOVER: 0.15,
    SMOOTH_DRAW: 0.40,
    VIDEO_SLIDE_INDEX: 8
};

// --- 3. ASSETS ---
const cssBase = "position: fixed; z-index: 2147483647 !important; pointer-events: none;";

const iconLink = document.createElement('link');
iconLink.href = "https://fonts.googleapis.com/icon?family=Material+Icons";
iconLink.rel = "stylesheet";
document.head.appendChild(iconLink);

// --- 4. UI ELEMENTS ---
const videoElement = document.createElement('video');
videoElement.style.cssText = "display:none;"; 
videoElement.autoplay = true; videoElement.playsInline = true; videoElement.muted = true;

const cursor = document.createElement('div');
cursor.style.cssText = cssBase + "width: 15px; height: 15px; background: #00ff88; border: 2px solid white; border-radius: 50%; transform: translate(-50%, -50%); display:none; box-shadow: 0 0 10px #00ff88; transition: width 0.2s;";

const statusText = document.createElement('div');
statusText.style.cssText = cssBase + "top: 30px; left: 50%; transform: translateX(-50%); background: rgba(0,0,0,0.8); color: cyan; padding: 10px 30px; font-family: 'Orbitron', sans-serif; font-size: 18px; border-radius: 4px; border-bottom: 2px solid cyan; opacity: 0; transition: opacity 0.3s; display: flex; align-items: center; gap: 10px;";

const statusIcon = document.createElement('span');
statusIcon.className = "material-icons"; 
statusIcon.textContent = "smart_toy";
statusIcon.style.fontSize = "24px";

const statusMessage = document.createElement('span');
statusMessage.textContent = "SYSTEM READY";

statusText.appendChild(statusIcon);
statusText.appendChild(statusMessage);

const canvas = document.createElement('canvas');
canvas.style.cssText = "position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; z-index: 9999; pointer-events: none;";
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

document.body.appendChild(canvas);
document.body.appendChild(videoElement);
document.body.appendChild(cursor);
document.body.appendChild(statusText);

const ctx = canvas.getContext('2d');
ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = '#FF3333';

// --- 5. HELPERS ---
function speak(text) {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const msg = new SpeechSynthesisUtterance(text);
        msg.rate = 1.2; window.speechSynthesis.speak(msg);
    }
}

let statusTimer;
function showStatus(msg, icon = "info") {
    statusIcon.textContent = icon;
    statusMessage.textContent = msg; 
    statusText.style.opacity = "1";
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { statusText.style.opacity = "0"; }, 2000);
}

window.addEventListener('resize', () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; ctx.lineWidth = 5; ctx.strokeStyle = '#FF3333'; });

function controlVideo(action) {
    const v = document.querySelector(".video-container");
    if (v) {
        if (action === "play") v.play();
        if (action === "pause") v.pause();
        return true;
    }
    return false;
}

// --- 6. HAND LOGIC ---
function isCurled(landmarks, i) { return landmarks[i*4+4].y > landmarks[i*4+2].y; }
function isExtended(landmarks, i) { return !isCurled(landmarks, i); }

function getDetailedState(landmarks) {
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const indexBase = landmarks[5];
    const pinch = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);

    return {
        indexUp: isExtended(landmarks, 1),
        middleUp: isExtended(landmarks, 2),
        ringUp: isExtended(landmarks, 3),
        pinkyUp: isExtended(landmarks, 4),
        isHandUpright: landmarks[0].y > landmarks[5].y,
        isThumbUp: thumbTip.y < indexBase.y - 0.05,
        isThumbDown: thumbTip.y > indexBase.y + 0.05,
        isOkSign: pinch < 0.08 && isExtended(landmarks, 2) && isExtended(landmarks, 3)
    };
}

// --- 7. START SYSTEM ---
async function startSystem() {
    const hands = new window.Hands({locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`});
    hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.7, minTrackingConfidence: 0.7 });
    hands.onResults(onHandFound);

    // Camera: Explicitly disable Audio
    const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 320, height: 240 },
        audio: false 
    });
    
    videoElement.srcObject = stream;
    videoElement.play();
    
    async function loop() {
        if (videoElement.readyState >= 2) await hands.send({image: videoElement});
        requestAnimationFrame(loop);
    }
    loop();
    showStatus("GESTURA ONLINE", "verified");
}

// --- 8. VOICE (ANTI-SPAM FIX) ---
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
    const rec = new SpeechRecognition();
    rec.continuous = true; 
    rec.lang = 'en-US';
    
    // Flag to stop infinite loops on error
    let isVoiceActive = true;

    rec.onresult = (e) => {
        const cmd = e.results[e.results.length - 1][0].transcript.toLowerCase();
        
        if (cmd.includes("slide")) {
            const num = cmd.match(/\d+/);
            const map = {"one":1, "two":2, "three":3, "four":4, "five":5, "six":6, "seven":7, "eight":8, "nine":9, "ten":10};
            let target = num ? parseInt(num[0]) : null;
            if (!target) { for(let k in map) if(cmd.includes(k)) target = map[k]; }
            
            if (target) {
                window.scrollTo({ top: (target - 1) * window.innerHeight, behavior: 'smooth' });
                showStatus("TELEPORTING...", "rocket_launch");
                speak("Going to slide " + target);
            }
        }
        else if (cmd.includes("clear") || cmd.includes("erase")) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            showStatus("CLEARED", "delete");
        }
    };

    // SAFETY 1: Stop trying if permission denied
    rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            console.log("Mic Permission Denied: Stopping Voice Engine.");
            isVoiceActive = false; // Kill the loop
            showStatus("VOICE DISABLED", "mic_off");
        }
    };

    // SAFETY 2: Polite Restart
    rec.onend = () => {
        if (isVoiceActive) {
            setTimeout(() => {
                try { rec.start(); } catch(e) { console.log("Voice Restart Ignored"); }
            }, 1000); 
        }
    };
    
    // SAFETY 3: Only start on User Click (Browsers trust this more)
    document.body.addEventListener('click', () => {
        if (isVoiceActive) {
            try { rec.start(); showStatus("VOICE ACTIVE", "mic"); } catch(e) {}
        }
    }, { once: true });
}

// --- 9. LOOP ---
let lastTime = 0, drawTime = 0, wipeTime = 0, isSpotlight = false, sx = 0, sy = 0;

function onHandFound(res) {
    if (!res.multiHandLandmarks[0]) return;
    const lm = res.multiHandLandmarks[0];
    const s = getDetailedState(lm);
    const now = Date.now();
    const slideIndex = Math.round(window.scrollY / window.innerHeight);

    const tx = (1 - lm[8].x) * window.innerWidth;
    const ty = lm[8].y * window.innerHeight;
    const factor = (s.indexUp && !s.middleUp) ? CONFIG.SMOOTH_DRAW : CONFIG.SMOOTH_HOVER;
    sx += (tx - sx) * factor; sy += (ty - sy) * factor;
    
    cursor.style.display = isSpotlight ? 'none' : 'block';
    cursor.style.left = sx + "px"; cursor.style.top = sy + "px";

    // 1. SPOTLIGHT
    if (s.isOkSign) {
        isSpotlight = true;
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.fillStyle = "rgba(0,0,0,0.85)";
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath(); ctx.arc(sx, sy, 150, 0, Math.PI*2); ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        ctx.beginPath(); ctx.arc(sx, sy, 150, 0, Math.PI*2); ctx.lineWidth=3; ctx.stroke();
        return;
    } else if (isSpotlight) {
        isSpotlight = false; ctx.clearRect(0,0,canvas.width,canvas.height);
    }

    // 2. WIPE
    if (s.indexUp && s.middleUp && s.ringUp && s.pinkyUp && s.isHandUpright) {
        if (!wipeTime) wipeTime = now;
        if (now - wipeTime > CONFIG.WIPE_DELAY) {
            ctx.clearRect(0,0,canvas.width,canvas.height);
            showStatus("WIPED", "delete_sweep"); wipeTime = now + 500;
        }
        return;
    } else wipeTime = 0;

    // 3. VIDEO (Slide 9 only)
    if (!s.indexUp && !s.middleUp && !s.ringUp && !s.pinkyUp) {
        if (slideIndex === CONFIG.VIDEO_SLIDE_INDEX && now - lastTime > CONFIG.COOLDOWN_VIDEO) {
            if (s.isThumbUp) { controlVideo("play"); showStatus("PLAY", "play_circle"); lastTime = now; }
            if (s.isThumbDown) { controlVideo("pause"); showStatus("PAUSE", "pause_circle"); lastTime = now; }
        }
        return;
    }

    // 4. NAV & DRAW
    if (s.isHandUpright) {
        if (s.indexUp && s.middleUp && s.ringUp) {
            cursor.style.background = "cyan";
            if (now - lastTime > CONFIG.COOLDOWN_NAV) {
                window.scrollBy({top: -window.innerHeight, behavior:'smooth'});
                showStatus("PREV", "arrow_back"); lastTime = now;
            }
        } else if (s.indexUp && s.middleUp) {
            cursor.style.background = "#00ff88";
            if (now - lastTime > CONFIG.COOLDOWN_NAV) {
                window.scrollBy({top: window.innerHeight, behavior:'smooth'});
                showStatus("NEXT", "arrow_forward"); lastTime = now;
            }
        } else if (s.indexUp) {
            if (!drawTime) drawTime = now;
            if (now - drawTime > CONFIG.DRAW_DELAY) {
                cursor.style.background = "red";
                ctx.lineTo(sx, sy); ctx.stroke(); ctx.beginPath(); ctx.moveTo(sx, sy);
            }
        } else {
            drawTime = 0; ctx.beginPath(); cursor.style.background = "#00ff88";
        }
    }
}

startSystem();