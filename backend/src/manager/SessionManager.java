package manager;

import model.ClassroomSession;
import exceptions.InvalidSessionException;
import exceptions.SessionClosedException;

import java.security.SecureRandom;
import java.util.HexFormat;

/**
 * Manages classroom sessions. Plain array + counter (no Collections).
 * Enforces ownership: a teacher may only access their own sessions.
 */
public class SessionManager {
    public static final int MAX_SESSIONS = 200;

    private final ClassroomSession[] sessions = new ClassroomSession[MAX_SESSIONS];
    private int sessionCount = 0;

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I/1/O/0 ambiguity

    /** Creates a session owned by the given teacher. */
    public synchronized ClassroomSession createSession(String teacherId, String title, String course, long now)
            throws InvalidSessionException {
        if (teacherId == null || teacherId.isBlank()) {
            throw new InvalidSessionException("A session must belong to a teacher.");
        }
        if (title == null || title.isBlank()) {
            throw new InvalidSessionException("Session title must not be empty.");
        }
        if (sessionCount >= MAX_SESSIONS) {
            throw new InvalidSessionException("Session storage is full.");
        }
        String sessionId = "ses-" + HexFormat.of().formatHex(randomBytes(6));
        String joinCode = generateUniqueJoinCode();
        ClassroomSession session = new ClassroomSession(sessionId, joinCode, title.trim(),
                course == null ? "" : course.trim(), teacherId, now);
        sessions[sessionCount++] = session;
        return session;
    }

    public synchronized ClassroomSession findById(String sessionId) throws InvalidSessionException {
        for (int i = 0; i < sessionCount; i++) {
            if (sessions[i].getSessionId().equals(sessionId)) return sessions[i];
        }
        throw new InvalidSessionException("Session '" + sessionId + "' does not exist.");
    }

    /** Resolves a student join code to a session; throws when unknown or closed. */
    public synchronized ClassroomSession findByJoinCode(String joinCode) throws InvalidSessionException, SessionClosedException {
        if (joinCode == null) throw new InvalidSessionException("A join code is required.");
        for (int i = 0; i < sessionCount; i++) {
            if (sessions[i].getJoinCode().equals(joinCode.trim().toUpperCase())) {
                if (!"active".equals(sessions[i].getStatus())) {
                    throw new SessionClosedException("Session '" + joinCode + "' has ended.");
                }
                return sessions[i];
            }
        }
        throw new InvalidSessionException("No open session with join code '" + joinCode + "'.");
    }

    /** Ownership check: throws unless the session belongs to the teacher. */
    public synchronized ClassroomSession requireOwnership(String sessionId, String teacherId)
            throws InvalidSessionException {
        ClassroomSession session = findById(sessionId);
        if (!session.getTeacherId().equals(teacherId)) {
            throw new InvalidSessionException("You do not have access to session '" + sessionId + "'.");
        }
        return session;
    }

    /** Returns sessions owned by a teacher via an array result (no Collections). */
    public synchronized ClassroomSession[] listByTeacher(String teacherId) {
        ClassroomSession[] temp = new ClassroomSession[sessionCount];
        int count = 0;
        for (int i = 0; i < sessionCount; i++) {
            if (sessions[i].getTeacherId().equals(teacherId)) temp[count++] = sessions[i];
        }
        ClassroomSession[] result = new ClassroomSession[count];
        for (int i = 0; i < count; i++) result[i] = temp[i];
        return result;
    }

    /**
     * Ends the session AND any question still active in it, so students
     * stop receiving a live question after the session closes.
     */
    public synchronized void endSession(String sessionId, String teacherId,
                                        QuestionManager questionManager) throws InvalidSessionException {
        ClassroomSession session = requireOwnership(sessionId, teacherId);
        session.setStatus("ended");
        if (questionManager != null) {
            questionManager.endActiveQuestionsForSession(sessionId);
        }
    }

    private String generateUniqueJoinCode() {
        while (true) {
            StringBuilder sb = new StringBuilder();
            byte[] bytes = randomBytes(6);
            for (int i = 0; i < bytes.length; i++) {
                sb.append(CODE_ALPHABET.charAt(Math.floorMod(bytes[i], CODE_ALPHABET.length())));
            }
            String candidate = sb.toString();
            boolean unique = true;
            for (int i = 0; i < sessionCount; i++) {
                if (sessions[i].getJoinCode().equals(candidate)) { unique = false; break; }
            }
            if (unique) return candidate;
        }
    }

    private byte[] randomBytes(int n) {
        byte[] bytes = new byte[n];
        RANDOM.nextBytes(bytes);
        return bytes;
    }

    public synchronized int getSessionCount() { return sessionCount; }

    // ---------------- persistence support (Part 3) ----------------

    /** Restore rejection reason: none, duplicate id, or duplicate join code. */
    public enum RestoreResult { ACCEPTED, DUPLICATE_ID, DUPLICATE_JOIN_CODE }

    /** Restores one session during startup loading; reports why a duplicate was rejected. */
    public synchronized RestoreResult restoreSession(ClassroomSession session) {
        for (int i = 0; i < sessionCount; i++) {
            if (sessions[i].getSessionId().equals(session.getSessionId())) return RestoreResult.DUPLICATE_ID;
            if (sessions[i].getJoinCode().equals(session.getJoinCode())) return RestoreResult.DUPLICATE_JOIN_CODE;
        }
        if (sessionCount >= MAX_SESSIONS) return RestoreResult.DUPLICATE_ID;
        sessions[sessionCount++] = session;
        return RestoreResult.ACCEPTED;
    }

    /** Snapshot of stored sessions for saving. */
    public synchronized ClassroomSession[] getAll() {
        ClassroomSession[] copy = new ClassroomSession[sessionCount];
        for (int i = 0; i < sessionCount; i++) copy[i] = sessions[i];
        return copy;
    }
}
