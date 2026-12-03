
package com.exam.secureonlineexamination.service;

import com.exam.secureonlineexamination.entity.Student;
import com.exam.secureonlineexamination.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StudentService {

    private final StudentRepository studentRepository;

    public StudentService(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    @Transactional
    public Student loginOrRegister(String studentId, String fullName) {

        return studentRepository.findByStudentId(studentId)
                .map(student -> {
                    student.setFullName(fullName);
                    return studentRepository.save(student);
                })
                .orElseGet(() ->
                        studentRepository.save(
                                new Student(studentId, fullName)
                        )
                );
    }
}
