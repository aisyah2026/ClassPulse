package model;

/**
 * One anonymised student response to a question, including the required
 * confidence level. Stores only the generated participant ID — never a name.
 */
public class StudentResponse {
    public static final String[] VALID_CONFIDENCE_LEVELS = {
        "Very confident", "Somewhat confident", "Just guessing", "Not sure"
    };

    private final String responseId;
    private final String questionId;
    private final String sessionId;
    private final String participantId;
    private final String answerText;      // MCQ: the option letter ("A".."D"); short answer: the text
    private final String confidence;
    private final long submittedAt;
    private String preliminaryResult;     // set by Question.evaluateAnswer(): CORRECT / INCORRECT / PARTIAL

    public StudentResponse(String responseId, String questionId, String sessionId, String participantId,
                           String answerText, String confidence, long submittedAt) {
        this.responseId = responseId;
        this.questionId = questionId;
        this.sessionId = sessionId;
        this.participantId = participantId;
        this.answerText = answerText;
        this.confidence = confidence;
        this.submittedAt = submittedAt;
    }

    public String getResponseId() { return responseId; }
    public String getQuestionId() { return questionId; }
    public String getSessionId() { return sessionId; }
    public String getParticipantId() { return participantId; }
    public String getAnswerText() { return answerText; }
    public String getConfidence() { return confidence; }
    public long getSubmittedAt() { return submittedAt; }
    public String getPreliminaryResult() { return preliminaryResult; }

    public void setPreliminaryResult(String preliminaryResult) { this.preliminaryResult = preliminaryResult; }

    /** Validates a confidence level against the four allowed values. */
    public static boolean isValidConfidence(String confidence) {
        for (String level : VALID_CONFIDENCE_LEVELS) {
            if (level.equals(confidence)) return true;
        }
        return false;
    }
}
