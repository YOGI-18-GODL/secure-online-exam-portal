
package com.exam.secureonlineexamination.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "suspicious_incidents")
public class SuspiciousIncident {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String studentId;

    @Column(nullable = false, length = 30)
    private String eventType;

    @Column(nullable = false, length = 10)
    private String direction;

    @Column(nullable = false)
    private Double angleDegrees;

    @Column(nullable = false)
    private Double durationSeconds;

    @Column(nullable = false)
    private LocalDateTime detectedAt;

    @Column(nullable = false, length = 20)
    private String reviewStatus = "PENDING";

    @Column(length = 1000)
    private String reviewNote = "";

    @PrePersist
    protected void onCreate() {
        if (detectedAt == null) {
            detectedAt = LocalDateTime.now();
        }
        if (reviewStatus == null) {
            reviewStatus = "PENDING";
        }
        if (reviewNote == null) {
            reviewNote = "";
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getStudentId() {
        return studentId;
    }

    public void setStudentId(String studentId) {
        this.studentId = studentId;
    }

    public String getEventType() {
        return eventType;
    }

    public void setEventType(String eventType) {
        this.eventType = eventType;
    }

    public String getDirection() {
        return direction;
    }

    public void setDirection(String direction) {
        this.direction = direction;
    }

    public Double getAngleDegrees() {
        return angleDegrees;
    }

    public void setAngleDegrees(Double angleDegrees) {
        this.angleDegrees = angleDegrees;
    }

    public Double getDurationSeconds() {
        return durationSeconds;
    }

    public void setDurationSeconds(Double durationSeconds) {
        this.durationSeconds = durationSeconds;
    }

    public LocalDateTime getDetectedAt() {
        return detectedAt;
    }

    public void setDetectedAt(LocalDateTime detectedAt) {
        this.detectedAt = detectedAt;
    }

    public String getReviewStatus() {
        return reviewStatus;
    }

    public void setReviewStatus(String reviewStatus) {
        this.reviewStatus = reviewStatus;
    }

    public String getReviewNote() {
        return reviewNote;
    }

    public void setReviewNote(String reviewNote) {
        this.reviewNote = reviewNote;
    }
}
