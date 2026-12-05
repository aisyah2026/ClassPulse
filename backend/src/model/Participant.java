package model;

import java.security.SecureRandom;

/**
 * A temporary anonymous participant. No name or account is stored;
 * the participant ID identifies a browser participation session only.
 */
public class Participant {
    private static final String ALPHABET = "abcdef0123456789";
    // SecureRandom: participant IDs are the duplicate-submission dedup key,
    // so they must not be predictable.
    private static final SecureRandom RANDOM = new SecureRandom();

    private final String participantId;
    private final String sessionId;
    private final long joinedAt;

    public Participant(String participantId, String sessionId, long joinedAt) {
        this.participantId = participantId;
        this.sessionId = sessionId;
        this.joinedAt = joinedAt;
    }

    /** Generates a short random anonymous participant ID. */
    public static String generateParticipantId() {
        StringBuilder sb = new StringBuilder("p-");
        for (int i = 0; i < 6; i++) {
            sb.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }

    public String getParticipantId() { return participantId; }
    public String getSessionId() { return sessionId; }
    public long getJoinedAt() { return joinedAt; }
}
