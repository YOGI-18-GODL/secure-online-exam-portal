
package com.exam.secureonlineexamination.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class IncidentReviewRequest {

    @NotBlank(message = "Review status is required")
    @Pattern(
            regexp = "PENDING|REVIEWED|DISMISSED",
            message = "Status must be PENDING, REVIEWED, or DISMISSED"
    )
    private String reviewStatus;

    @Size(max = 1000, message = "Review note must not exceed 1000 characters")
    private String reviewNote = "";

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
