
package com.exam.secureonlineexamination.repository;

import com.exam.secureonlineexamination.entity.SuspiciousIncident;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SuspiciousIncidentRepository
        extends JpaRepository<SuspiciousIncident, Long> {

    List<SuspiciousIncident> findAllByOrderByDetectedAtDesc();

    List<SuspiciousIncident> findByStudentIdOrderByDetectedAtDesc(
            String studentId
    );
}
