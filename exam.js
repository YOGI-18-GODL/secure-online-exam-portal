
"use strict";

document.addEventListener("DOMContentLoaded", function () {
    // 1. Validate student session
    const studentData = sessionStorage.getItem("examStudent");

    if (!studentData) {
        window.location.replace("/index.html");
        return;
    }

    let student;

    try {
        student = JSON.parse(studentData);
    } catch (error) {
        sessionStorage.removeItem("examStudent");
        window.location.replace("/index.html");
        return;
    }

    if (!student || !student.studentId) {
        window.location.replace("/index.html");
        return;
    }

    // 2. Examination questions
    const questions = [
        {
            question: "Which language is primarily used to style web pages?",
            options: ["HTML", "CSS", "SQL", "Java"],
            answer: 1
        },
        {
            question: "Which data structure follows FIFO?",
            options: ["Stack", "Tree", "Queue", "Graph"],
            answer: 2
        },
        {
            question: "What does CPU stand for?",
            options: [
                "Central Processing Unit",
                "Computer Personal Unit",
                "Central Program Utility",
                "Control Processing User"
            ],
            answer: 0
        },
        {
            question: "Which of the following is a relational database?",
            options: ["MySQL", "HTML", "CSS", "React"],
            answer: 0
        },
        {
            question: "Which keyword is used to inherit a class in Java?",
            options: ["implements", "inherits", "extends", "instanceof"],
            answer: 2
        },
        {
            question: "Which protocol is commonly used to access web pages?",
            options: ["HTTP", "FTP", "SMTP", "SSH"],
            answer: 0
        },
        {
            question: "What does RAM stand for?",
            options: [
                "Read Access Memory",
                "Random Access Memory",
                "Rapid Application Module",
                "Run Access Machine"
            ],
            answer: 1
        },
        {
            question: "Which HTML element creates a hyperlink?",
            options: ["<link>", "<p>", "<a>", "<href>"],
            answer: 2
        },
        {
            question:
                "Which JavaScript keyword declares a reassignable block-scoped variable?",
            options: ["const", "let", "static", "final"],
            answer: 1
        },
        {
            question: "Which of the following is an open-source operating system?",
            options: ["Linux", "Microsoft Windows", "macOS", "iOS"],
            answer: 0
        }
    ];

    const EXAM_DURATION_SECONDS = 15 * 60;
    const ANSWERS_KEY = "examAnswers";

    // 3. Restore valid saved answers
    let answers = {};

    try {
        const saved = JSON.parse(
            sessionStorage.getItem(ANSWERS_KEY) || "{}"
        );

        if (saved && typeof saved === "object" && !Array.isArray(saved)) {
            Object.keys(saved).forEach(key => {
                const questionIndex = Number(key);
                const answerIndex = Number(saved[key]);

                if (
                    Number.isInteger(questionIndex) &&
                    questionIndex >= 0 &&
                    questionIndex < questions.length &&
                    Number.isInteger(answerIndex) &&
                    answerIndex >= 0 &&
                    answerIndex < questions[questionIndex].options.length
                ) {
                    answers[questionIndex] = answerIndex;
                }
            });
        }
    } catch (error) {
        answers = {};
    }

    let currentQuestion = 0;
    let submitted = false;
    let submitting = false;
    let examStarted = false;
    let stopTimer = null;

    // 4. HTML elements
    const $ = id => document.getElementById(id);

    const studentWelcome = $("studentWelcome");
    const questionText = $("questionText");
    const questionCounter = $("questionCounter");
    const optionsList = $("optionsList");
    const questionNav = $("questionNav");
    const answeredCount = $("answeredCount");
    const progressFill = $("progressFill");
    const examMessage = $("examMessage");

    const examContent = $("examContent");
    const cameraStatus = $("status");
    const startExamButton = $("startExamButton");

    const previousButton = $("previousButton");
    const nextButton = $("nextButton");
    const clearButton = $("clearButton");
    const submitButton = $("submitButton");

    const requiredElements = [
        studentWelcome,
        questionText,
        questionCounter,
        optionsList,
        questionNav,
        answeredCount,
        progressFill,
        previousButton,
        nextButton,
        clearButton,
        submitButton,
        examContent,
        startExamButton,
        examMessage
    ];

    if (requiredElements.some(element => !element)) {
        console.error(
            "SecureExam: Required HTML elements are missing. Check exam.html."
        );
        return;
    }

    studentWelcome.textContent =
        "Student: " +
        (student.name || student.fullName || "Student") +
        " | ID: " + student.studentId;

    // Keep questions hidden until camera startup and calibration succeed.
    examContent.hidden = true;

    // 5. Message and answer utilities
    function showMessage(message) {
        examMessage.textContent = message;
        examMessage.hidden = false;
    }

    function hideMessage() {
        examMessage.textContent = "";
        examMessage.hidden = true;
    }

    function saveAnswers() {
        sessionStorage.setItem(ANSWERS_KEY, JSON.stringify(answers));
    }

    function getAnsweredCount() {
        return Object.keys(answers).filter(
            key => answers[key] !== undefined
        ).length;
    }

    // 6. Wait for head-monitor.js to initialize
    async function waitForWebcamModule() {
        for (let attempt = 0; attempt < 50; attempt++) {
            const webcam = window.SecureExamWebcam;

            if (
                webcam &&
                typeof webcam.start === "function" &&
                typeof webcam.calibrate === "function" &&
                typeof webcam.stop === "function"
            ) {
                return webcam;
            }

            await new Promise(resolve => setTimeout(resolve, 100));
        }

        throw new Error(
            "Webcam module did not initialize. Check head-monitor.js and reload the page."
        );
    }

    // 7. Render question navigation
    function renderNavigation() {
        questionNav.replaceChildren();

        questions.forEach((question, index) => {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "question-number";
            button.textContent = String(index + 1);

            if (index === currentQuestion) {
                button.classList.add("current");
            }

            if (answers[index] !== undefined) {
                button.classList.add("answered");
            }

            button.disabled = !examStarted || submitted || submitting;

            button.addEventListener("click", () => {
                if (!examStarted || submitted || submitting) return;

                currentQuestion = index;
                renderQuestion();
            });

            questionNav.appendChild(button);
        });

        answeredCount.textContent =
            getAnsweredCount() + " of " +
            questions.length + " questions answered";
    }

    // 8. Render current question
    function renderQuestion() {
        if (submitted) return;

        const question = questions[currentQuestion];

        questionCounter.textContent =
            "Question " + (currentQuestion + 1) +
            " of " + questions.length;

        questionText.textContent = question.question;

        progressFill.style.width =
            ((currentQuestion + 1) / questions.length * 100) + "%";

        optionsList.replaceChildren();

        question.options.forEach((optionText, optionIndex) => {
            const label = document.createElement("label");
            label.className = "option";

            const radio = document.createElement("input");
            radio.type = "radio";
            radio.name = "answer";
            radio.value = String(optionIndex);
            radio.checked = answers[currentQuestion] === optionIndex;
            radio.disabled = !examStarted || submitting;

            if (radio.checked) {
                label.classList.add("selected");
            }

            const span = document.createElement("span");
            span.textContent = optionText;

            radio.addEventListener("change", () => {
                if (!examStarted || submitted || submitting) return;

                answers[currentQuestion] = optionIndex;
                saveAnswers();
                hideMessage();
                renderQuestion();
            });

            label.append(radio, span);
            optionsList.appendChild(label);
        });

        previousButton.disabled =
            !examStarted || currentQuestion === 0 || submitting;

        nextButton.disabled =
            !examStarted ||
            currentQuestion === questions.length - 1 ||
            submitting;

        clearButton.disabled = !examStarted || submitting;
        submitButton.disabled = !examStarted || submitting;

        renderNavigation();
    }

    // 9. Question navigation
    previousButton.addEventListener("click", () => {
        if (
            !examStarted ||
            submitted ||
            submitting ||
            currentQuestion === 0
        ) {
            return;
        }

        currentQuestion--;
        renderQuestion();
    });

    nextButton.addEventListener("click", () => {
        if (
            !examStarted ||
            submitted ||
            submitting ||
            currentQuestion >= questions.length - 1
        ) {
            return;
        }

        currentQuestion++;
        renderQuestion();
    });

    clearButton.addEventListener("click", () => {
        if (!examStarted || submitted || submitting) return;

        delete answers[currentQuestion];
        saveAnswers();
        hideMessage();
        renderQuestion();
    });

    // 10. Start webcam, calibrate, then start the examination
    startExamButton.addEventListener("click", async () => {
        if (examStarted || submitted || submitting) return;

        startExamButton.disabled = true;
        startExamButton.textContent = "Starting camera...";
        hideMessage();

        let webcam = null;

        try {
            webcam = await waitForWebcamModule();

            const cameraStarted = await webcam.start();

            if (!cameraStarted) {
                throw new Error(
                    "Camera could not start. Check camera permission and try again."
                );
            }

            if (cameraStatus) {
                cameraStatus.textContent =
                    "Camera started. Detecting face for calibration...";
            }

            let calibrated = false;

            for (let attempt = 0; attempt < 30; attempt++) {
                calibrated = webcam.calibrate();

                if (calibrated) break;

                await new Promise(resolve => setTimeout(resolve, 200));
            }

            if (!calibrated) {
                throw new Error(
                    "Face not detected for calibration. Face the camera and retry."
                );
            }

            if (typeof window.startExamTimer !== "function") {
                throw new Error(
                    "Exam timer is unavailable. Check timer.js."
                );
            }

            // Reveal questions only after successful camera calibration.
            examStarted = true;
            examContent.hidden = false;
            startExamButton.hidden = true;

            if (cameraStatus) {
                cameraStatus.textContent =
                    "Exam active — webcam monitoring is enabled.";
            }

            hideMessage();
            renderQuestion();

            stopTimer = window.startExamTimer(
                EXAM_DURATION_SECONDS,
                () => {
                    void finishExam("time_up");
                }
            );

            if (typeof stopTimer !== "function") {
                throw new Error(
                    "The exam timer did not initialize correctly."
                );
            }

        } catch (error) {
            console.error("SecureExam startup failed:", error);

            if (typeof stopTimer === "function") {
                stopTimer();
                stopTimer = null;
            }

            examStarted = false;
            examContent.hidden = true;
            startExamButton.hidden = false;
            startExamButton.disabled = false;
            startExamButton.textContent = "Retry Start Exam";

            if (webcam) {
                try {
                    webcam.stop();
                } catch (stopError) {
                    console.error("Could not stop webcam:", stopError);
                }
            }

            if (cameraStatus) {
                cameraStatus.textContent = "Waiting to start exam";
            }

            showMessage(
                error && error.message
                    ? error.message
                    : "Could not start the examination. Please retry."
            );
        }
    });

    // 11. Stop webcam and timer when leaving the page
    function stopMonitoring() {
        if (typeof stopTimer === "function") {
            stopTimer();
            stopTimer = null;
        }

        try {
            window.SecureExamWebcam?.stop();
        } catch (error) {
            console.error("Webcam cleanup failed:", error);
        }
    }

    window.addEventListener("pagehide", stopMonitoring);

    // 12. Submit examination and save result in Spring Boot
    async function finishExam(reason) {
        if (!examStarted || submitted || submitting) return;

        submitting = true;
        hideMessage();

        if (typeof stopTimer === "function") {
            stopTimer();
            stopTimer = null;
        }

        previousButton.disabled = true;
        nextButton.disabled = true;
        clearButton.disabled = true;
        submitButton.disabled = true;

        showMessage("Submitting examination. Please wait...");

        const answersToSend = {};

        Object.keys(answers).forEach(key => {
            const questionIndex = Number(key);
            const answerIndex = answers[key];

            if (
                Number.isInteger(questionIndex) &&
                questionIndex >= 0 &&
                questionIndex < questions.length &&
                Number.isInteger(answerIndex) &&
                answerIndex >= 0 &&
                answerIndex < questions[questionIndex].options.length
            ) {
                answersToSend[questionIndex] = answerIndex;
            }
        });

        try {
            const response = await fetch("/api/exam-results", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify({
                    studentId: student.studentId,
                    answers: answersToSend,
                    reason: reason
                })
            });

            const responseText = await response.text();

            if (!response.ok) {
                throw new Error(
                    "HTTP " + response.status + ": " + responseText
                );
            }

            let savedResult;

            try {
                savedResult = JSON.parse(responseText);
            } catch (error) {
                throw new Error("Server returned invalid JSON.");
            }

            if (
                savedResult.id == null ||
                savedResult.score == null ||
                savedResult.total == null
            ) {
                throw new Error(
                    "The server did not return a valid saved result."
                );
            }

            const result = {
                id: savedResult.id,
                score: savedResult.score,
                total: savedResult.total,
                attempted: savedResult.attempted,
                reason: savedResult.reason || reason,
                submittedAt:
                    savedResult.submittedAt || new Date().toISOString()
            };

            sessionStorage.setItem(
                "examResult",
                JSON.stringify(result)
            );

            sessionStorage.setItem(
                ANSWERS_KEY,
                JSON.stringify(answersToSend)
            );

            submitted = true;
            submitting = false;

            // Result is saved successfully; stop monitoring immediately.
            stopMonitoring();

            if (cameraStatus) {
                cameraStatus.textContent = "Examination submitted.";
            }

            showMessage("Result saved successfully. Opening results...");

            window.location.replace("/result.html");

        } catch (error) {
            console.error("Exam submission failed:", error);

            submitting = false;

            showMessage(
                "Result could not be saved. Please try submitting again. " +
                (error && error.message ? error.message : "")
            );

            // Keep the webcam running while submission is retried.
            renderQuestion();
        }
    }


    // 13. Manual submission
    submitButton.addEventListener("click", async () => {
        if (!examStarted || submitted || submitting) return;

        const unanswered = questions.length - getAnsweredCount();

        const confirmationMessage = unanswered > 0
            ? "You have " + unanswered +
              " unanswered question(s). Submit anyway?"
            : "Are you sure you want to submit the examination?";

        if (!window.confirm(confirmationMessage)) return;

        await finishExam("manual");
    });

    // 14. Automatically end the examination after the third warning.
    window.addEventListener("secureExam:force-end", async (event) => {
        if (!examStarted || submitted || submitting) return;

        const reason = event.detail?.reason || "third_warning";

        // Show a clear ending message.
        const warningTitle = document.querySelector("#warningBox .warning-title");
        const warningMessage = document.querySelector("#warningBox .warning-message");
        const warningBox = document.getElementById("warningBox");

        if (warningBox) {
            warningBox.hidden = false;
            if (warningTitle) {
                warningTitle.textContent = "EXAMINATION ENDED";
            }
            if (warningMessage) {
                warningMessage.textContent =
                    "The third suspicious head movement was detected. Your examination is being submitted.";
            }
        }

        try {
            await finishExam(reason);
        } catch (error) {
            console.error("Automatic exam submission failed:", error);
        }
    });





    // 14. Initial page state
    renderQuestion();

    examContent.hidden = true;
    startExamButton.hidden = false;
    startExamButton.disabled = false;

    showMessage(
        "Click Start Exam to start webcam monitoring and begin the examination."
    );

    console.log(
        "SecureExam loaded successfully:",
        questions.length,
        "questions"
    );
});
