
package com.exam.secureonlineexamination.repository;

import com.exam.secureonlineexamination.entity.ExamResult;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExamResultRepository
        extends JpaRepository<ExamResult, Long> {


    List<ExamResult> findByStudentIdOrderBySubmittedAtDesc(String studentId);
    List<ExamResult> findAllByOrderBySubmittedAtDesc();
}
