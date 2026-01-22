// logic.js - The Brains (Self-Contained Camera)

console.log("Gesture Logic: Starting...");

// --- 1. UI Elements ---
const videoElement = document.createElement('video');
videoElement.style.cssText = "position:fixed; bottom:10px; right:10px; width:160px; z-index:2147483647; transform:scaleX(-1); border:2px solid #00ff88; border-radius:10px; opacity:0.8; pointer-events:none;";
// Essential settings
videoElement.autoplay = true;
videoElement.playsInline = true;
videoElement.muted = true; // Important for auto-play

const cursor = document.createElement('div');
cursor.style.cssText = "position:fixed; width:20px; height:20px; background:rgba(255,0,0,0.7); border-radius:50%; z-index:2147483647; pointer-events:none; transform:translate(-50%, -50%); display:none;";

const statusText = document.createElement('div');
statusText.style.cssText = "position:fixed; top:10px; left:50%; transform:translateX(-50%); background:black; color:#00ff88; padding:5px 15px; z-index:2147483647; font-family:monospace; border-radius:5px; font-weight:bold;";
statusText.innerText = "INITIALIZING...";

document.body.appendChild(videoElement);
document.body.appendChild(cursor);
document.body.appendChild(statusText);

// --- 2. Start System ---
async function startSystem() {
    try {
        statusText.innerText = "STARTING AI...";

        // Check if Hands AI loaded
        if (!window.Hands) {
            throw new Error("Hands AI library not found! Reload page.");
        }

        // Initialize MediaPipe Hands
        const hands = new window.Hands({locateFile: (file) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        }});

        hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5
        });

        hands.onResults(onHandFound);

        // --- NEW CUSTOM CAMERA LOGIC (Replaces camera_utils.js) ---
        statusText.innerText = "REQUESTING CAM...";
        
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 320, height: 240 }
        });

        videoElement.srcObject = stream;
        
        // Wait for video to be ready
        videoElement.onloadedmetadata = () => {
            videoElement.play();
            statusText.innerText = "GESTURE ACTIVE";
            setTimeout(() => { statusText.style.display = 'none'; }, 3000);
            
            // Start the Loop
            predictWebcam();
        };

        // The Loop Function
        async function predictWebcam() {
            // Send video frame to AI
            await hands.send({image: videoElement});
            // Request next frame
            requestAnimationFrame(predictWebcam);
        }

    } catch (err) {
        console.error(err);
        statusText.innerText = "ERROR: " + err.message;
        statusText.style.color = "red";
    }
}

// --- 3. Gesture Logic ---
let isPinching = false;
function onHandFound(results) {
    cursor.style.display = 'block';
    
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const landmarks = results.multiHandLandmarks[0];
        
        // 1. Move Cursor
        const x = (1 - landmarks[8].x) * window.innerWidth;
        const y = landmarks[8].y * window.innerHeight;
        
        cursor.style.left = x + "px";
        cursor.style.top = y + "px";

        // 2. Scroll Logic
        if (y < 100) window.scrollBy(0, -20);
        if (y > window.innerHeight - 100) window.scrollBy(0, 20);

        // 3. Click Logic (Pinch)
        const dx = landmarks[4].x - landmarks[8].x;
        const dy = landmarks[4].y - landmarks[8].y;
        
        if (Math.sqrt(dx*dx + dy*dy) < 0.05) {
            if (!isPinching) {
                isPinching = true;
                cursor.style.background = "yellow";
                const element = document.elementFromPoint(x, y);
                if (element) element.click();
            }
        } else {
            isPinching = false;
            cursor.style.background = "rgba(255,0,0,0.7)";
        }
    }
}

// Run
startSystem();