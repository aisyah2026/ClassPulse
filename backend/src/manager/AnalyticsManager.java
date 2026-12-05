package manager;

import model.MultipleChoiceQuestion;
import model.Question;
import model.StudentResponse;

/**
 * Computes classroom analytics (participation, distributions) from the
 * managers' data. Holds no storage of its own — it reads through the
 * other managers, so no array/counter pair is needed here.
 */
public class AnalyticsManager {

    /** Overall numbers for a session (participants joined / responses / rate). */
    public static Stats computeStats(String sessionId, int responsesSubmitted,
                                     ParticipantManager participantManager) {
        int joined = participantManager.countBySession(sessionId);
        return new Stats(joined, responsesSubmitted);
    }

    /** Distribution of MCQ option letters for a question, indexed A..D. */
    public static int[] computeAnswerDistribution(Question question, StudentResponse[] responses) {
        int[] counts = new int[MultipleChoiceQuestion.OPTION_COUNT];
        for (StudentResponse r : responses) {
            String answer = r.getAnswerText().trim().toUpperCase();
            if (MultipleChoiceQuestion.isValidOptionLetter(answer)) {
                counts[answer.charAt(0) - 'A']++;
            }
        }
        return counts;
    }

    /** Confidence distribution for a question, ordered as VALID_CONFIDENCE_LEVELS. */
    public static int[] computeConfidenceDistribution(StudentResponse[] responses) {
        int[] counts = new int[StudentResponse.VALID_CONFIDENCE_LEVELS.length];
        for (StudentResponse r : responses) {
            for (int i = 0; i < StudentResponse.VALID_CONFIDENCE_LEVELS.length; i++) {
                if (StudentResponse.VALID_CONFIDENCE_LEVELS[i].equals(r.getConfidence())) {
                    counts[i]++;
                    break;
                }
            }
        }
        return counts;
    }

    /** Participation rate in percent (responders / joined), rounded to nearest —
     *  matches the rounding used for distribution percentages in the server. */
    public static int participationRate(int joined, int responses) {
        if (joined == 0) return 0;
        return Math.round((float) responses * 100 / joined);
    }

    /** Simple value holder for headline stats (plain class, no Collections). */
    public static class Stats {
        public final int participantsJoined;
        public final int responsesSubmitted;
        public final int participationRate;

        public Stats(int participantsJoined, int responsesSubmitted) {
            this.participantsJoined = participantsJoined;
            this.responsesSubmitted = responsesSubmitted;
            this.participationRate = participationRate(participantsJoined, responsesSubmitted);
        }
    }
}
