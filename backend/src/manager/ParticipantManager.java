package manager;

import model.ClassroomSession;
import model.Participant;
import exceptions.InvalidSessionException;
import exceptions.SessionClosedException;

import java.util.Arrays;

/**
 * Manages anonymous participants. Plain array + counter (no Collections).
 * Enforces: closed sessions cannot accept participants; the same browser
 * participation session may not join twice.
 */
public class ParticipantManager {
    public static final int MAX_PARTICIPANTS = 5000;

    private final Participant[] participants = new Participant[MAX_PARTICIPANTS];
    private int participantCount = 0;

    /**
     * Joins a participant to an open session, generating an anonymous ID.
     * Returns the existing participant when the same participation token
     * re-joins (idempotent), otherwise creates a new one.
     */
    public synchronized Participant join(ClassroomSession session, String participationToken, long now)
            throws InvalidSessionException, SessionClosedException {
        if (session == null) throw new InvalidSessionException("Session is required.");
        if (!"active".equals(session.getStatus())) {
            throw new SessionClosedException("This session is closed and no longer accepts participants.");
        }
        if (participationToken != null) {
            Participant existing = findByToken(session.getSessionId(), participationToken);
            if (existing != null) return existing;
        }
        if (participantCount >= MAX_PARTICIPANTS) {
            throw new InvalidSessionException("Participant storage is full.");
        }
        // Generate an id that is unique across ALL sessions (a collision would
        // silently merge two students' answers).
        String participantId = Participant.generateParticipantId();
        while (findById(participantId) != null) {
            participantId = Participant.generateParticipantId();
        }
        Participant participant = new Participant(participantId, session.getSessionId(), now);
        participants[participantCount++] = participant;
        if (participationToken != null) {
            bindToken(participant.getParticipantId(), participationToken);
        }
        return participant;
    }

    public synchronized Participant findById(String participantId) {
        for (int i = 0; i < participantCount; i++) {
            if (participants[i].getParticipantId().equals(participantId)) return participants[i];
        }
        return null;
    }

    /** In-memory mapping of a browser participation token -> participant. */
    private final String[] participationTokens = new String[MAX_PARTICIPANTS];
    private final String[] tokenParticipantIds = new String[MAX_PARTICIPANTS];
    private int tokenCount = 0;

    public synchronized void bindToken(String participantId, String participationToken) {
        if (tokenCount >= MAX_PARTICIPANTS) return;
        participationTokens[tokenCount] = participationToken;
        tokenParticipantIds[tokenCount] = participantId;
        tokenCount++;
    }

    /** Snapshot of token bindings for persistence (plain arrays: token + participantId pairs). */
    public synchronized String[][] getAllTokenBindings() {
        String[][] bindings = new String[tokenCount][2];
        for (int i = 0; i < tokenCount; i++) {
            bindings[i][0] = participationTokens[i];
            bindings[i][1] = tokenParticipantIds[i];
        }
        return bindings;
    }

    public synchronized Participant findByToken(String sessionId, String participationToken) {
        for (int i = 0; i < tokenCount; i++) {
            if (participationTokens[i].equals(participationToken)) {
                Participant p = findById(tokenParticipantIds[i]);
                if (p != null && p.getSessionId().equals(sessionId)) return p;
            }
        }
        return null;
    }

    /** Counts participants joined to a session. */
    public synchronized int countBySession(String sessionId) {
        int count = 0;
        for (int i = 0; i < participantCount; i++) {
            if (participants[i].getSessionId().equals(sessionId)) count++;
        }
        return count;
    }

    /** Returns participant IDs for a session as a plain array. */
    public synchronized String[] listParticipantIds(String sessionId) {
        String[] temp = new String[participantCount];
        int count = 0;
        for (int i = 0; i < participantCount; i++) {
            if (participants[i].getSessionId().equals(sessionId)) temp[count++] = participants[i].getParticipantId();
        }
        return Arrays.copyOf(temp, count);
    }

    public synchronized int getParticipantCount() { return participantCount; }

    // ---------------- persistence support (Part 3) ----------------

    /** Restores one participant during startup loading; false on duplicate id. */
    public synchronized boolean restoreParticipant(Participant participant) {
        for (int i = 0; i < participantCount; i++) {
            if (participants[i].getParticipantId().equals(participant.getParticipantId())) return false;
        }
        if (participantCount >= MAX_PARTICIPANTS) return false;
        participants[participantCount++] = participant;
        return true;
    }

    /** Snapshot of stored participants for saving. */
    public synchronized Participant[] getAll() {
        Participant[] copy = new Participant[participantCount];
        for (int i = 0; i < participantCount; i++) copy[i] = participants[i];
        return copy;
    }
}
