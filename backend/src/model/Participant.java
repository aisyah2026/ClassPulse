package model;

import java.util.Random;

/**
 * A temporary anonymous participant. No name or account is stored;
 * the participant ID identifies a browser participation session only.
 */
public class Participant {
    private static final String ALPHABET = "abcdef0123456789";
    private static final Random RANDOM = new Random();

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
