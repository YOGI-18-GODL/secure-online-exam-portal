
package com.exam.secureonlineexamination.controller;

import com.exam.secureonlineexamination.dto.IncidentRequest;
import com.exam.secureonlineexamination.dto.IncidentReviewRequest;
import com.exam.secureonlineexamination.entity.SuspiciousIncident;
import com.exam.secureonlineexamination.service.SuspiciousIncidentService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/incidents")
public class IncidentController {

    private final SuspiciousIncidentService service;

    public IncidentController(SuspiciousIncidentService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createIncident(
            @Valid @RequestBody IncidentRequest request) {

        SuspiciousIncident saved = service.saveIncident(request);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "Incident saved successfully");
        response.put("incident", saved);

        return response;
    }

    @GetMapping
    public List<SuspiciousIncident> getAllIncidents() {
        return service.getAllIncidents();
    }

    @GetMapping("/student/{studentId}")
    public List<SuspiciousIncident> getIncidentsByStudent(
            @PathVariable String studentId) {
        return service.getIncidentsByStudent(studentId);
    }

    @PutMapping("/{id}/review")
    public SuspiciousIncident updateReview(
            @PathVariable Long id,
            @Valid @RequestBody IncidentReviewRequest request) {

        return service.updateReview(id, request);
    }
}
