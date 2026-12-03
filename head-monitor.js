
import {
    FaceLandmarker,
    FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";

const video = document.getElementById("webcam");
const startBtn = document.getElementById("startBtn");
const calibrateBtn = document.getElementById("calibrateBtn");
const stopBtn = document.getElementById("stopBtn");

const statusBox = document.getElementById("status");
const angleDisplay = document.getElementById("angle");
const durationDisplay = document.getElementById("duration");
const stateDisplay = document.getElementById("state");

const angleInput = document.getElementById("angleThreshold");
const durationInput = document.getElementById("durationThreshold");

let cameraStream = null;
let faceLandmarker = null;
let animationId = null;
let startingCamera = null;

let baselineYaw = null;
let smoothedYaw = null;
let turnStartedAt = null;
let belowThresholdSince = null;
let lastTurnDirection = null;
let warningShown = false;
let lastVideoTime = -1;
let lastYaw = null;

const SMOOTHING_FACTOR = 0.25;
const RESET_DELAY_MS = 300;
const HYSTERESIS_DEGREES = 3;

function setStatus(message, type = "") {
    if (!statusBox) return;
    statusBox.textContent = message;
    statusBox.className = "status " + type;
}

function resetTurn() {
    turnStartedAt = null;
    belowThresholdSince = null;
    lastTurnDirection = null;
    warningShown = false;

    if (durationDisplay) {
        durationDisplay.textContent = "0.0 s";
    }
}

async function loadFaceLandmarker() {
    const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );

    faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/" +
                "face_landmarker/face_landmarker/float16/1/" +
                "face_landmarker.task",
            delegate: "GPU"
        },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: true
    });
}

async function startWebcam() {
    if (cameraStream) return true;

    // Share an in-progress startup instead of reporting a false failure.
    if (startingCamera) return startingCamera;

    startingCamera = (async () => {
        if (
            !video || !statusBox || !angleDisplay ||
            !durationDisplay || !stateDisplay ||
            !angleInput || !durationInput
        ) {
            throw new Error("Required webcam HTML elements are missing.");
        }

        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error("Camera access requires HTTPS or localhost.");
        }

        setStatus("Starting secure camera monitoring...");

        if (!faceLandmarker) {
            await loadFaceLandmarker();
        }

        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: "user",
                width: { ideal: 640 },
                height: { ideal: 480 }
            },
            audio: false
        });

        cameraStream = stream;
        video.srcObject = stream;

        try {
            await video.play();
        } catch (error) {
            stream.getTracks().forEach(track => track.stop());
            cameraStream = null;
            video.srcObject = null;
            throw error;
        }

        baselineYaw = null;
        smoothedYaw = null;
        lastYaw = null;
        lastVideoTime = -1;
        resetTurn();

        if (calibrateBtn) calibrateBtn.disabled = false;
        if (stopBtn) stopBtn.disabled = false;
        if (startBtn) startBtn.disabled = true;

        setStatus("Camera ready. Keep your face toward the screen.");
        stateDisplay.textContent = "Waiting for face";

        detectFrame();

        window.dispatchEvent(
            new CustomEvent("secureExam:camera-started")
        );

        return true;
    })();

    try {
        return await startingCamera;
    } catch (error) {
        console.error("Webcam startup error:", error);

        if (cameraStream) {
            cameraStream.getTracks().forEach(track => track.stop());
            cameraStream = null;
        }

        if (video) video.srcObject = null;

        if (startBtn) startBtn.disabled = false;
        if (calibrateBtn) calibrateBtn.disabled = true;
        if (stopBtn) stopBtn.disabled = true;

        setStatus(
            "Camera startup failed. Check camera permission and retry.",
            "warning"
        );

        window.dispatchEvent(new CustomEvent("secureExam:camera-error", {
            detail: { message: error.message || "Camera startup failed." }
        }));

        return false;
    } finally {
        startingCamera = null;
    }
}

function getYawDegrees(result) {
    const matrices = result.facialTransformationMatrixes;

    if (!matrices || !matrices.length || !matrices[0]?.data) {
        return null;
    }

    const data = matrices[0].data;
    const yawRadians = Math.atan2(data[8], data[10]);
    const yaw = yawRadians * (180 / Math.PI);

    return Number.isFinite(yaw) ? yaw : null;
}

function calibrate() {
    if (!cameraStream || smoothedYaw === null) {
        setStatus("Face not detected. Look at the camera and retry.", "warning");
        return false;
    }

    baselineYaw = smoothedYaw;
    resetTurn();

    stateDisplay.textContent = "Calibrated";
    setStatus("Camera verification successful.", "normal");

    window.dispatchEvent(
        new CustomEvent("secureExam:calibrated")
    );

    return true;
}

function detectFrame() {
    if (!cameraStream || !faceLandmarker) return;

    if (video.readyState < 2) {
        animationId = requestAnimationFrame(detectFrame);
        return;
    }

    if (video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;

        try {
            const result = faceLandmarker.detectForVideo(
                video,
                performance.now()
            );

            const yaw = getYawDegrees(result);

            if (yaw === null) {
                lastYaw = null;
                smoothedYaw = null;

                if (angleDisplay) angleDisplay.textContent = "--°";
                if (stateDisplay) stateDisplay.textContent = "Face not detected";

                resetTurn();
                setStatus("Keep your face visible to the camera.", "warning");
            } else {
                lastYaw = yaw;

                if (smoothedYaw === null) {
                    smoothedYaw = yaw;
                } else {
                    smoothedYaw +=
                        SMOOTHING_FACTOR * (yaw - smoothedYaw);
                }

                processYaw();
            }
        } catch (error) {
            console.error("Face detection error:", error);
            setStatus("Face detection error. Please retry.", "warning");
        }
    }

    if (cameraStream) {
        animationId = requestAnimationFrame(detectFrame);
    }
}

async function logIncident(direction, angleDegrees, durationSeconds) {
    let studentId = null;

    try {
        const storedStudent = sessionStorage.getItem("examStudent");

        if (storedStudent) {
            studentId = JSON.parse(storedStudent)?.studentId || null;
        }
    } catch (error) {
        console.error("Could not read student session:", error);
    }

    if (!studentId) {
        console.error("Incident not saved: student ID is missing.");
        return;
    }

    const payload = {
        studentId: String(studentId),
        eventType: "HEAD_TURN",
        direction: direction.toUpperCase(),
        angleDegrees: Number(angleDegrees.toFixed(2)),
        durationSeconds: Number(durationSeconds.toFixed(2))
    };

    // Send the notification event once. The integration file must not POST again.
    window.dispatchEvent(new CustomEvent("secureExam:incident-detected", {
        detail: {
            ...payload,
            message: "Please keep your face toward the screen."
        }
    }));

    try {
        const response = await fetch("/api/incidents", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error("Incident API returned HTTP " + response.status);
        }

        const saved = await response.json();

        console.log("Incident saved:", saved);

        window.dispatchEvent(new CustomEvent("secureExam:incident-saved", {
            detail: { incident: saved, payload }
        }));
    } catch (error) {
        console.error("Incident logging failed:", error);

        window.dispatchEvent(new CustomEvent("secureExam:incident-save-failed", {
            detail: {
                message: error.message || "Incident save failed.",
                payload
            }
        }));
    }
}

function processYaw() {
    if (smoothedYaw === null) return;

    if (baselineYaw === null) {
        stateDisplay.textContent = "Calibration required";
        return;
    }

    const relativeAngle = smoothedYaw - baselineYaw;
    const angle = Math.abs(relativeAngle);

    angleDisplay.textContent = angle.toFixed(1) + "°";

    const threshold = Number(angleInput.value);
    const durationThreshold = Number(durationInput.value);

    if (
        !Number.isFinite(threshold) ||
        !Number.isFinite(durationThreshold) ||
        threshold < 5 || threshold > 60 ||
        durationThreshold < 1 || durationThreshold > 30
    ) {
        resetTurn();
        stateDisplay.textContent = "Invalid settings";
        setStatus("Invalid monitoring configuration.", "warning");
        return;
    }

    const now = performance.now();

    if (angle > threshold) {
        belowThresholdSince = null;

        if (turnStartedAt === null) {
            turnStartedAt = now;
            warningShown = false;
            lastTurnDirection = relativeAngle < 0 ? "Left" : "Right";
        }

        const elapsedSeconds = (now - turnStartedAt) / 1000;
        durationDisplay.textContent = elapsedSeconds.toFixed(1) + " s";

        if (elapsedSeconds >= durationThreshold) {
            stateDisplay.textContent = "Warning";

            if (!warningShown) {
                warningShown = true;
                void logIncident(lastTurnDirection, angle, elapsedSeconds);
                setStatus("Suspicious head movement detected.", "warning");
            }
        } else {
            stateDisplay.textContent = "Head turned";
        }

        return;
    }

    if (
        turnStartedAt !== null &&
        angle >= threshold - HYSTERESIS_DEGREES
    ) {
        belowThresholdSince = null;

        const elapsedSeconds = (now - turnStartedAt) / 1000;
        durationDisplay.textContent = elapsedSeconds.toFixed(1) + " s";
        stateDisplay.textContent = warningShown ? "Warning" : "Head turned";
        return;
    }

    if (turnStartedAt !== null) {
        if (belowThresholdSince === null) {
            belowThresholdSince = now;
        }

        if (now - belowThresholdSince < RESET_DELAY_MS) {
            return;
        }
    }

    resetTurn();
    stateDisplay.textContent = "Normal";
    setStatus("Monitoring active.", "normal");
}

function stopWebcam() {
    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }

    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }

    if (video) video.srcObject = null;

    baselineYaw = null;
    smoothedYaw = null;
    lastYaw = null;
    lastVideoTime = -1;

    resetTurn();

    if (startBtn) startBtn.disabled = false;
    if (calibrateBtn) calibrateBtn.disabled = true;
    if (stopBtn) stopBtn.disabled = true;

    if (angleDisplay) angleDisplay.textContent = "--°";
    if (stateDisplay) stateDisplay.textContent = "Idle";

    setStatus("Camera stopped.");
}

if (calibrateBtn) {
    calibrateBtn.addEventListener("click", calibrate);
}

if (startBtn) {
    startBtn.addEventListener("click", () => {
        void startWebcam();
    });
}

if (stopBtn) {
    stopBtn.addEventListener("click", stopWebcam);
}

window.SecureExamWebcam = {
    start: startWebcam,
    stop: stopWebcam,
    calibrate: calibrate
};

console.info("SecureExam: webcam controller initialized.");

window.addEventListener("secureExam:start-camera", () => {
    void startWebcam();
});

window.addEventListener("secureExam:stop-camera", stopWebcam);
window.addEventListener("beforeunload", stopWebcam);
