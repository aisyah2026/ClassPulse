package model;

/**
 * A classroom session owned by exactly one teacher.
 */
public class ClassroomSession {
    private final String sessionId;     // internal unique ID
    private final String joinCode;      // short human-friendly code for students
    private final String title;
    private final String course;
    private final String teacherId;     // owner — used for ownership validation
    private long createdAt;
    private String status;              // "active" or "ended"

    public ClassroomSession(String sessionId, String joinCode, String title, String course, String teacherId, long createdAt) {
        this.sessionId = sessionId;
        this.joinCode = joinCode;
        this.title = title;
        this.course = course;
        this.teacherId = teacherId;
        this.createdAt = createdAt;
        this.status = "active";
    }

    public String getSessionId() { return sessionId; }
    public String getJoinCode() { return joinCode; }
    public String getTitle() { return title; }
    public String getCourse() { return course; }
    public String getTeacherId() { return teacherId; }
    public long getCreatedAt() { return createdAt; }
    public String getStatus() { return status; }

    public void setStatus(String status) { this.status = status; }
}
