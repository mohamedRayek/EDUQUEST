package com.platform.platform.Services;

import com.platform.platform.entity.Course;
import com.platform.platform.entity.Message;
import com.platform.platform.entity.Student;
import com.platform.platform.entity.Teacher;
import com.platform.platform.entity.dto.ContactDTO;
import com.platform.platform.entity.dto.MessageDTO;
import com.platform.platform.entity.dto.SendMessageRequest;
import com.platform.platform.entity.dto.ThreadDTO;
import com.platform.platform.repo.CourseRepository;
import com.platform.platform.repo.MessageRepository;
import com.platform.platform.repo.StudentRepository;
import com.platform.platform.repo.TeacherRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Real messaging between the accounts that exist in the database.
 *
 * There is no thread table: a conversation is the pair of people, so the list
 * screen is built from the messages themselves. Contacts come from the courses
 * that link the two sides (a teacher's enrolled students, a student's teachers),
 * never from a fixed list.
 */
@Service
@Slf4j
public class MessageService {

    public static final String STUDENT = "STUDENT";
    public static final String TEACHER = "TEACHER";

    private final MessageRepository messageRepository;
    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;
    private final CourseRepository courseRepository;

    public MessageService(MessageRepository messageRepository,
                          StudentRepository studentRepository,
                          TeacherRepository teacherRepository,
                          CourseRepository courseRepository) {
        this.messageRepository = messageRepository;
        this.studentRepository = studentRepository;
        this.teacherRepository = teacherRepository;
        this.courseRepository = courseRepository;
    }

    /** People this user can start a conversation with, taken from the course links. */
    @Transactional(readOnly = true)
    public List<ContactDTO> contacts(Integer me, String myRole) {
        Map<String, ContactDTO> out = new LinkedHashMap<>();

        if (TEACHER.equals(myRole)) {
            for (Course course : courseRepository.findAll()) {
                if (course.getTeacher() == null || !me.equals(course.getTeacher().getId())) {
                    continue;
                }
                if (course.getStudents() == null) {
                    continue;
                }
                for (Student s : course.getStudents()) {
                    String key = STUDENT + ":" + s.getId();
                    out.putIfAbsent(key, new ContactDTO(s.getId(), STUDENT, s.getName(), s.getEmail()));
                }
            }
            return new ArrayList<>(out.values());
        }

        // A student may write to the teachers of the courses they are enrolled in.
        for (Course course : courseRepository.findAll()) {
            if (course.getStudents() == null || course.getTeacher() == null) {
                continue;
            }
            boolean enrolled = course.getStudents().stream()
                    .anyMatch(s -> s.getId() != null && s.getId().equals(me));
            if (!enrolled) {
                continue;
            }
            Teacher t = course.getTeacher();
            out.putIfAbsent(TEACHER + ":" + t.getId(),
                    new ContactDTO(t.getId(), TEACHER, t.getName(), t.getSubject()));
        }
        // Nobody enrolled yet: the student can still reach any instructor, which is
        // how the platform behaves before a purchase.
        if (out.isEmpty()) {
            for (Teacher t : teacherRepository.findAll()) {
                out.putIfAbsent(TEACHER + ":" + t.getId(),
                        new ContactDTO(t.getId(), TEACHER, t.getName(), t.getSubject()));
            }
        }
        return new ArrayList<>(out.values());
    }

    /** The message list: one row per person, newest conversation first. */
    @Transactional(readOnly = true)
    public List<ThreadDTO> threads(Integer me, String myRole) {
        Map<String, ThreadDTO> byPerson = new LinkedHashMap<>();
        Map<String, Long> unread = new LinkedHashMap<>();

        for (Message m : messageRepository.inbox(me, myRole)) {
            boolean incoming = me.equals(m.getRecipientId()) && myRole.equals(m.getRecipientRole());
            String role = incoming ? m.getSenderRole() : m.getRecipientRole();
            Integer id = incoming ? m.getSenderId() : m.getRecipientId();
            String key = role + ":" + id;

            if (incoming && m.getReadAt() == null) {
                unread.merge(key, 1L, Long::sum);
            }
            byPerson.putIfAbsent(key, new ThreadDTO(id, role, nameOf(role, id),
                    subtitleOf(role, id), m.getBody(), m.getCreatedAt(), 0));
        }

        List<ThreadDTO> out = new ArrayList<>();
        for (Map.Entry<String, ThreadDTO> e : byPerson.entrySet()) {
            ThreadDTO t = e.getValue();
            out.add(new ThreadDTO(t.userId(), t.role(), t.name(), t.subtitle(),
                    t.lastMessage(), t.lastAt(), unread.getOrDefault(e.getKey(), 0L)));
        }
        return out;
    }

    /** One conversation, oldest first, and it marks the incoming side as read. */
    @Transactional
    public List<MessageDTO> conversation(Integer me, String myRole, String otherRole, Integer otherId) {
        String role = normaliseRole(otherRole);
        messageRepository.markRead(me, myRole, otherId, role, LocalDateTime.now());

        List<MessageDTO> out = new ArrayList<>();
        for (Message m : messageRepository.conversation(me, myRole, otherId, role)) {
            boolean mine = me.equals(m.getSenderId()) && myRole.equals(m.getSenderRole());
            out.add(new MessageDTO(m.getId(), mine, m.getBody(), m.getCreatedAt()));
        }
        return out;
    }

    /** Stores a message and hands it back, so the UI can append it without refetching. */
    @Transactional
    public MessageDTO send(Integer me, String myRole, SendMessageRequest req) {
        String role = normaliseRole(req.recipientRole());
        String body = req.body() == null ? "" : req.body().trim();
        if (body.isEmpty()) {
            throw new IllegalArgumentException("Message body is required");
        }
        if (req.recipientId() == null || req.recipientId().equals(me) && role.equals(myRole)) {
            throw new IllegalArgumentException("A message needs a recipient other than yourself");
        }
        if (nameOf(role, req.recipientId()) == null) {
            throw new IllegalArgumentException("No " + role.toLowerCase() + " with id " + req.recipientId());
        }

        Message m = new Message();
        m.setSenderId(me);
        m.setSenderRole(myRole);
        m.setRecipientId(req.recipientId());
        m.setRecipientRole(role);
        m.setBody(body);
        m = messageRepository.save(m);
        log.info("Message {} from {} {} to {} {}", m.getId(), myRole, me, role, req.recipientId());
        return new MessageDTO(m.getId(), true, m.getBody(), m.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public long unread(Integer me, String myRole) {
        return messageRepository.countByRecipientIdAndRecipientRoleAndReadAtIsNull(me, myRole);
    }

    private String normaliseRole(String role) {
        if (role == null) {
            throw new IllegalArgumentException("Role is required");
        }
        String r = role.trim().toUpperCase();
        if (!STUDENT.equals(r) && !TEACHER.equals(r)) {
            throw new IllegalArgumentException("Unknown role: " + role);
        }
        return r;
    }

    private String nameOf(String role, Integer id) {
        if (id == null) {
            return null;
        }
        if (TEACHER.equals(role)) {
            return teacherRepository.findById(id).map(Teacher::getName).orElse(null);
        }
        return studentRepository.findById(id).map(Student::getName).orElse(null);
    }

    private String subtitleOf(String role, Integer id) {
        if (id == null) {
            return "";
        }
        if (TEACHER.equals(role)) {
            return teacherRepository.findById(id).map(Teacher::getSubject).orElse("");
        }
        return studentRepository.findById(id).map(Student::getEmail).orElse("");
    }
}
