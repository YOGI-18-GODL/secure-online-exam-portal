
"use strict";

const studentText = sessionStorage.getItem("examStudent");
const resultText = sessionStorage.getItem("examResult");
const answersText = sessionStorage.getItem("examAnswers");

if (!studentText || !resultText || !answersText) {
    window.location.replace("index.html");
} else {
    const student = JSON.parse(studentText);
    const result = JSON.parse(resultText);
    const answers = JSON.parse(answersText);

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
            options: ["HTTP", "FTP only", "SMTP only", "SSH only"],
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
            question: "Which JavaScript keyword declares a block-scoped variable that can be reassigned?",
            options: ["const", "let", "static", "final"],
            answer: 1
        },
        {
            question: "Which operating system is open source?",
            options: ["Linux", "Microsoft Windows", "macOS", "iOS"],
            answer: 0
        }
    ];

    document.getElementById("studentNameResult").textContent = student.name;
    document.getElementById("scoreDisplay").textContent =
        `${result.score}/${result.total}`;

    const validAnswers = Object.keys(answers).filter(key => {
        const index = Number(key);
        const selected = Number(answers[key]);

        return Number.isInteger(index) &&
            index >= 0 && index < questions.length &&
            Number.isInteger(selected) &&
            selected >= 0 && selected < questions[index].options.length;
    });

    document.getElementById("attemptedResult").textContent =
        `${validAnswers.length}/${questions.length}`;

    const accuracy = validAnswers.length
        ? Math.round((result.score / validAnswers.length) * 100)
        : 0;

    document.getElementById("accuracyResult").textContent = `${accuracy}%`;

    document.getElementById("resultDescription").textContent =
        result.reason === "time_up"
            ? "The timer expired and your demo examination was submitted."
            : "Your demo examination was submitted successfully.";

    document.getElementById("submissionInfo").textContent =
        "Student ID: " + student.studentId +
        " · Submitted: " + new Date(result.submittedAt).toLocaleString();

    const reviewList = document.getElementById("reviewList");

    questions.forEach((q, index) => {
        const item = document.createElement("article");
        item.className = "review-item";

        const title = document.createElement("h3");
        title.textContent = `${index + 1}. ${q.question}`;

        const selected = answers[index];
        const selectedText = selected === undefined
            ? "Not answered"
            : q.options[Number(selected)];

        const selectedLine = document.createElement("p");
        selectedLine.textContent = "Your answer: " + selectedText;

        if (selected !== undefined && Number(selected) === q.answer) {
            selectedLine.classList.add("correct-text");
        } else if (selected !== undefined) {
            selectedLine.classList.add("wrong-text");
        }

        const correctLine = document.createElement("p");
        correctLine.className = "correct-text";
        correctLine.textContent = "Correct answer: " + q.options[q.answer];

        item.append(title, selectedLine, correctLine);
        reviewList.appendChild(item);
    });

    function returnHome() {
        sessionStorage.removeItem("examStudent");
        sessionStorage.removeItem("examAnswers");
        sessionStorage.removeItem("examDeadline");
        sessionStorage.removeItem("examResult");
        window.location.href = "index.html";
    }

    document.getElementById("homeButton").addEventListener("click", returnHome);
    document.getElementById("newExamButton").addEventListener("click", returnHome);
}
