
package com.exam.secureonlineexamination.service;

import com.exam.secureonlineexamination.dto.IncidentRequest;
import com.exam.secureonlineexamination.dto.IncidentReviewRequest;
import com.exam.secureonlineexamination.entity.SuspiciousIncident;
import com.exam.secureonlineexamination.repository.SuspiciousIncidentRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class SuspiciousIncidentService {

    private final SuspiciousIncidentRepository repository;

    public SuspiciousIncidentService(
            SuspiciousIncidentRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public SuspiciousIncident saveIncident(IncidentRequest request) {
        SuspiciousIncident incident = new SuspiciousIncident();

        incident.setStudentId(request.getStudentId().trim());
        incident.setEventType(request.getEventType());
        incident.setDirection(request.getDirection());
        incident.setAngleDegrees(request.getAngleDegrees());
        incident.setDurationSeconds(request.getDurationSeconds());

        return repository.save(incident);
    }

    @Transactional(readOnly = true)
    public List<SuspiciousIncident> getAllIncidents() {
        return repository.findAllByOrderByDetectedAtDesc();
    }

    @Transactional(readOnly = true)
    public List<SuspiciousIncident> getIncidentsByStudent(
            String studentId) {
        return repository.findByStudentIdOrderByDetectedAtDesc(
                studentId
        );
    }

    @Transactional
    public SuspiciousIncident updateReview(
            Long id,
            IncidentReviewRequest request) {

        SuspiciousIncident incident = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Incident not found"
                ));

        incident.setReviewStatus(request.getReviewStatus());

        String note = request.getReviewNote();
        incident.setReviewNote(note == null ? "" : note.trim());

        return repository.save(incident);
    }
}
