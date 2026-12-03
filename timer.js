
"use strict";

window.startExamTimer = function (durationSeconds, onTimeUp) {
    const timerElement = document.getElementById("timer");
    const deadlineKey = "examDeadline";

    let deadline = Number(sessionStorage.getItem(deadlineKey));

    if (!deadline || !Number.isFinite(deadline)) {
        deadline = Date.now() + durationSeconds * 1000;
        sessionStorage.setItem(deadlineKey, String(deadline));
    }

    let intervalId = null;
    let finished = false;

    function updateTimer() {
        if (finished) return;

        const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
        const minutes = Math.floor(remaining / 60);
        const seconds = remaining % 60;

        timerElement.textContent =
            String(minutes).padStart(2, "0") + ":" +
            String(seconds).padStart(2, "0");

        timerElement.style.color = remaining <= 60 ? "#ffaaaa" : "#ffffff";

        if (remaining <= 0) {
            finished = true;
            clearInterval(intervalId);
            onTimeUp();
        }
    }

    updateTimer();

    if (!finished) {
        intervalId = setInterval(updateTimer, 250);
    }

    return function stopTimer() {
        finished = true;
        clearInterval(intervalId);
    };
};
