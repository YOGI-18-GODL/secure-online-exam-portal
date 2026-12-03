
"use strict";

(() => {
    let warningCount = 0;
    let examEnding = false;
    let warningBox;
    let warningTimeout;

    function createWarningBox() {
        if (warningBox) return warningBox;

        warningBox = document.createElement("div");
        warningBox.id = "warningBox";
        warningBox.hidden = true;
        warningBox.setAttribute("role", "alert");
        warningBox.setAttribute("aria-live", "assertive");

        warningBox.innerHTML = `
            <div class="warning-card">
                <h2 class="warning-title"></h2>
                <p class="warning-message"></p>
            </div>
        `;

        document.body.appendChild(warningBox);
        return warningBox;
    }

    function showWarning(title, message) {
        const box = createWarningBox();

        window.clearTimeout(warningTimeout);

        box.querySelector(".warning-title").textContent = title;
        box.querySelector(".warning-message").textContent = message;
        box.hidden = false;
    }

    function hideWarning() {
        if (warningBox) warningBox.hidden = true;
    }

    window.addEventListener("secureExam:incident-detected", event => {
        if (examEnding) return;

        warningCount++;

        if (warningCount >= 3) {
            examEnding = true;

            showWarning(
                "⚠ THIRD WARNING",
                "Three suspicious head movements have been detected. " +
                "Your examination will end in 3 seconds."
            );

           warningTimeout = window.setTimeout(() => {
               window.dispatchEvent(
                   new CustomEvent("secureExam:force-end", {
                       detail: { reason: "third_warning" }
                   })
               );

               // Safety fallback: do not leave the student stuck indefinitely.
               window.setTimeout(() => {
                   if (document.getElementById("warningBox") &&
                       !document.getElementById("warningBox").hidden) {
                       window.location.replace("/result.html");
                   }
               }, 7000);

           }, 3000);

            return;
        }

        const direction = event.detail?.direction || "sideways";

        showWarning(
            `⚠ WARNING ${warningCount} OF 3`,
            `Your head turned ${direction}. Please face the screen. ` +
            "Further incidents may end your examination."
        );

        warningTimeout = window.setTimeout(() => {
            if (!examEnding) hideWarning();
        }, 4000);
    });

    window.addEventListener("secureExam:force-end", () => {
        examEnding = true;
    });

    window.addEventListener("secureExam:camera-error", () => {
        showWarning(
            "CAMERA VERIFICATION FAILED",
            "Your camera could not start. Please retry or contact the supervisor."
        );
    });

    window.addEventListener("secureExam:calibrated", () => {
        if (!examEnding) hideWarning();
    });
})();
