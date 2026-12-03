
package com.exam.secureonlineexamination.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class IncidentRequest {

    @NotBlank
    @Size(max = 100)
    private String studentId;

    @NotBlank
    @Pattern(regexp = "HEAD_TURN")
    private String eventType;

    @NotBlank
    @Pattern(regexp = "LEFT|RIGHT")
    private String direction;

    @DecimalMin("0.0")
    @DecimalMax("180.0")
    private Double angleDegrees;

    @DecimalMin("0.0")
    @DecimalMax("3600.0")
    private Double durationSeconds;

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
}
