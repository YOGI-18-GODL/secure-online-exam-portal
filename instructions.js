
"use strict";

const studentData = sessionStorage.getItem("examStudent");

if (!studentData) {
    window.location.replace("index.html");
} else {
    document.getElementById("backButton").addEventListener("click", function () {
        window.location.href = "index.html";
    });

    document.getElementById("startExamButton").addEventListener("click", function () {
        // The countdown starts when the exam page is opened.
        sessionStorage.removeItem("examDeadline");
        sessionStorage.removeItem("examAnswers");
        window.location.href = "exam.html";
    });
}




























































































































