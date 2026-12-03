
"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("loginForm");
    const errorBox = document.getElementById("loginError");

    if (!loginForm || !errorBox) {
        console.error("Login form or error message element is missing.");
        return;
    }

    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = document.getElementById("studentName")?.value.trim();
        const studentId = document.getElementById("studentId")?.value.trim();
        const submitButton = loginForm.querySelector(
            'button[type="submit"], input[type="submit"]'
        );

        errorBox.hidden = true;

        if (!name || name.length < 2) {
            errorBox.textContent =
                "Please enter a name containing at least 2 characters.";
            errorBox.hidden = false;
            return;
        }

        if (!studentId || !/^[a-zA-Z0-9_-]{3,30}$/.test(studentId)) {
            errorBox.textContent =
                "Enter a student ID using 3–30 letters, numbers, hyphens or underscores.";
            errorBox.hidden = false;
            return;
        }

        if (submitButton) submitButton.disabled = true;

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    studentId: studentId,
                    fullName: name
                })
            });

            if (!response.ok) {
                throw new Error(
                    "Login request failed with status " + response.status
                );
            }

            const student = await response.json();

            sessionStorage.setItem("examStudent", JSON.stringify({
                name: student.fullName,
                studentId: student.studentId,
                databaseId: student.id
            }));

            sessionStorage.removeItem("examAnswers");
            sessionStorage.removeItem("examDeadline");
            sessionStorage.removeItem("examResult");

            window.location.href = "/instructions.html";

        } catch (error) {
            console.error("Login request failed:", error);
            errorBox.textContent =
                "Unable to save your student details. Check that the server is running and try again.";
            errorBox.hidden = false;

        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });
});
