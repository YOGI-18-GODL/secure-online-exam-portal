
"use strict";

const INCIDENTS_API = "/api/incidents";
const RESULTS_API = "/api/exam-results";

let allIncidents = [];
let allResults = [];

let incidentsLoaded = false;
let resultsLoaded = false;

const $ = (id) => document.getElementById(id);

/* ---------------- COMMON HELPERS ---------------- */

function setMessage(id, message, isError = false) {
    const element = $(id);
    if (!element) return;

    element.textContent = message;
    element.classList.toggle("error", isError);
}

async function getJson(url) {
    const response = await fetch(url, {
        method: "GET",
        headers: {
            "Accept": "application/json"
        },
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error(`${url} returned HTTP ${response.status}`);
    }

    return response.json();
}

function formatDate(value) {
    if (value === null || value === undefined || value === "") {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString();
}

function addCell(row, value, className = "") {
    const cell = row.insertCell();

    cell.textContent =
        value === null || value === undefined || value === ""
            ? "—"
            : String(value);

    if (className) {
        cell.className = className;
    }

    return cell;
}

function showEmptyRow(tbody, columnCount, message) {
    const row = tbody.insertRow();
    const cell = row.insertCell();

    cell.colSpan = columnCount;
    cell.textContent = message;
    cell.className = "muted";
    cell.style.textAlign = "center";
    cell.style.padding = "24px";

    return row;
}

function normalise(value) {
    return String(value ?? "").trim().toLowerCase();
}

function safeNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
}

/* ---------------- INCIDENT LOADING ---------------- */

async function loadSuspiciousIncidents() {
    try {
        const data = await getJson(INCIDENTS_API);

        if (!Array.isArray(data)) {
            throw new Error("Incident API did not return a JSON array.");
        }

        allIncidents = data;
        incidentsLoaded = true;

        allIncidents.sort((a, b) => {
            const dateA = new Date(a.detectedAt || 0).getTime() || 0;
            const dateB = new Date(b.detectedAt || 0).getTime() || 0;

            return dateB - dateA;
        });

        updateIncidentStatistics();
        renderIncidents();

        setMessage(
            "incidentMessage",
            `Successfully loaded ${allIncidents.length} incident(s). Last updated ${new Date().toLocaleTimeString()}.`
        );
    } catch (error) {
        console.error("Incident loading failed:", error);

        if (!incidentsLoaded) {
            const tbody = $("incidentsTableBody");

            if (tbody) {
                tbody.replaceChildren();
                showEmptyRow(
                    tbody,
                    10,
                    "Unable to load incidents. Check the Spring Boot server and API."
                );
            }

            ["totalIncidents", "pendingIncidents", "reviewedIncidents"]
                .forEach(id => {
                    if ($(id)) $(id).textContent = "—";
                });
        }

        setMessage(
            "incidentMessage",
            "Incident API unavailable. Check that Spring Boot is running.",
            true
        );
    }
}

/* ---------------- INCIDENT STATISTICS ---------------- */

function updateIncidentStatistics() {
    const total = allIncidents.length;

    const pending = allIncidents.filter(incident => {
        const status = normalise(incident.reviewStatus || "PENDING");
        return status === "pending";
    }).length;

    const reviewed = allIncidents.filter(incident => {
        return normalise(incident.reviewStatus) === "reviewed";
    }).length;

    if ($("totalIncidents")) {
        $("totalIncidents").textContent = total;
    }

    if ($("pendingIncidents")) {
        $("pendingIncidents").textContent = pending;
    }

    if ($("reviewedIncidents")) {
        $("reviewedIncidents").textContent = reviewed;
    }
}

/* ---------------- READ-ONLY STATUS BADGE ---------------- */

function createStatusBadge(reviewStatus) {
    const status = String(reviewStatus || "PENDING")
        .trim()
        .toUpperCase();

    const badge = document.createElement("span");
    badge.classList.add("badge");

    switch (status) {
        case "REVIEWED":
            badge.classList.add("badge-reviewed");
            break;

        case "DISMISSED":
            badge.classList.add("badge-dismissed");
            break;

        default:
            badge.classList.add("badge-pending");
    }

    // Display text only. No dropdown or editing control.
    badge.textContent = status;

    return badge;
}

/* ---------------- INCIDENT TABLE ---------------- */

function renderIncidents() {
    const tbody = $("incidentsTableBody");
    if (!tbody) return;

    tbody.replaceChildren();

    const searchText = normalise($("incidentSearch")?.value);
    const selectedDirection = normalise($("directionFilter")?.value);

    const filtered = allIncidents.filter(incident => {
        const searchFields = [
            incident.id,
            incident.studentId,
            incident.eventType,
            incident.direction,
            incident.angleDegrees,
            incident.durationSeconds,
            incident.detectedAt,
            incident.reviewStatus,
            incident.reviewNote
        ];

        const matchesSearch =
            !searchText ||
            searchFields.some(value => normalise(value).includes(searchText));

        const matchesDirection =
            !selectedDirection ||
            normalise(incident.direction) === selectedDirection;

        return matchesSearch && matchesDirection;
    });

    if (filtered.length === 0) {
        showEmptyRow(tbody, 10, "No matching incidents found.");
        return;
    }

    filtered.forEach(incident => {
        const row = tbody.insertRow();

        addCell(row, incident.id);
        addCell(row, incident.studentId);
        addCell(row, incident.eventType);
        addCell(row, incident.direction);

        const angle = incident.angleDegrees;
        addCell(
            row,
            angle === null || angle === undefined || angle === ""
                ? "—"
                : `${angle}°`
        );

        addCell(row, incident.durationSeconds);
        addCell(row, formatDate(incident.detectedAt));

        // Review Status is read-only.
        const statusCell = row.insertCell();
        statusCell.appendChild(
            createStatusBadge(incident.reviewStatus)
        );

        // Reviewer Note is read-only.
        addCell(
            row,
            incident.reviewNote || "No review note",
            "note-cell"
        );

        // There are no review editing actions.
        addCell(row, "—", "muted");
    });
}

/* ---------------- EXAM RESULTS LOADING ---------------- */

async function loadExamResults() {
    try {
        const data = await getJson(RESULTS_API);

        if (!Array.isArray(data)) {
            throw new Error("Exam results API did not return a JSON array.");
        }

        allResults = data;
        resultsLoaded = true;

        updateResultStatistics();
        renderResults();

        setMessage(
            "resultsMessage",
            `Successfully loaded ${allResults.length} exam result(s). Last updated ${new Date().toLocaleTimeString()}.`
        );
    } catch (error) {
        console.error("Exam results loading failed:", error);

        if (!resultsLoaded) {
            const tbody = $("resultsTableBody");

            if (tbody) {
                tbody.replaceChildren();
                showEmptyRow(
                    tbody,
                    5,
                    "Unable to load exam results. Check the results API."
                );
            }

            if ($("totalResults")) {
                $("totalResults").textContent = "—";
            }
        }

        setMessage(
            "resultsMessage",
            "Exam results API unavailable. Check that Spring Boot is running.",
            true
        );
    }
}

/* ---------------- RESULTS STATISTICS ---------------- */

function updateResultStatistics() {
    if ($("totalResults")) {
        $("totalResults").textContent = allResults.length;
    }
}

/* ---------------- EXAM RESULTS TABLE ---------------- */

function renderResults() {
    const tbody = $("resultsTableBody");
    if (!tbody) return;

    tbody.replaceChildren();

    const searchText = normalise($("studentSearch")?.value);

    const filtered = allResults.filter(result => {
        const fields = [
            result.id,
            result.studentId,
            result.studentName,
            result.score,
            result.marks,
            result.totalMarks,
            result.maxMarks,
            result.examName,
            result.submittedAt,
            result.createdAt,
            result.examDate
        ];

        return !searchText ||
            fields.some(value => normalise(value).includes(searchText));
    });

    if (filtered.length === 0) {
        showEmptyRow(tbody, 5, "No matching exam results found.");
        return;
    }

    filtered.forEach(result => {
        const row = tbody.insertRow();

        addCell(row, result.id);

        addCell(
            row,
            result.studentId || result.studentName
        );

        const score = result.score ?? result.marks;
        const total = result.totalMarks ?? result.maxMarks;

        addCell(row, score);
        addCell(row, total);

        addCell(
            row,
            formatDate(
                result.submittedAt ||
                result.createdAt ||
                result.examDate
            )
        );
    });
}

/* ---------------- FILTERS ---------------- */

function clearFilters() {
    if ($("incidentSearch")) {
        $("incidentSearch").value = "";
    }

    if ($("directionFilter")) {
        $("directionFilter").value = "";
    }

    if ($("studentSearch")) {
        $("studentSearch").value = "";
    }

    renderIncidents();
    renderResults();
}

/* ---------------- DASHBOARD REFRESH ---------------- */

let refreshInProgress = false;

async function refreshDashboard() {
    if (refreshInProgress) return;

    refreshInProgress = true;

    const refreshButton = $("refreshAllBtn");

    if (refreshButton) {
        refreshButton.disabled = true;
        refreshButton.textContent = "↻ Refreshing...";
    }

    try {
        await Promise.all([
            loadSuspiciousIncidents(),
            loadExamResults()
        ]);
    } finally {
        refreshInProgress = false;

        if (refreshButton) {
            refreshButton.disabled = false;
            refreshButton.textContent = "↻ Refresh Dashboard";
        }
    }
}

/* ---------------- INITIALISE DASHBOARD ---------------- */

document.addEventListener("DOMContentLoaded", () => {
    $("refreshAllBtn")?.addEventListener(
        "click",
        refreshDashboard
    );

    $("refreshIncidentsBtn")?.addEventListener(
        "click",
        loadSuspiciousIncidents
    );

    $("refreshResultsBtn")?.addEventListener(
        "click",
        loadExamResults
    );

    $("incidentSearch")?.addEventListener(
        "input",
        renderIncidents
    );

    $("directionFilter")?.addEventListener(
        "change",
        renderIncidents
    );

    $("studentSearch")?.addEventListener(
        "input",
        renderResults
    );

    $("clearSearchBtn")?.addEventListener(
        "click",
        clearFilters
    );

    refreshDashboard();

    // Refresh records every five seconds when the page is visible.
    window.setInterval(() => {
        if (!document.hidden) {
            refreshDashboard();
        }
    }, 5000);
});
