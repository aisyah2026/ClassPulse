package model;

/**
 * Abstract parent of all question types. Subclasses must define how an
 * answer is evaluated; callers work through Question references so the
 * overridden evaluateAnswer() is selected polymorphically at runtime.
 */
public abstract class Question {
    public static final String RESULT_CORRECT = "CORRECT";
    public static final String RESULT_PARTIAL = "PARTIAL";
    public static final String RESULT_INCORRECT = "INCORRECT";

    protected final String questionId;
    protected final String sessionId;
    protected String text;
    protected String answerKey;      // teacher-only expected answer
    protected String rubric;         // teacher-only marking rubric (short answers)
    protected String status;         // "pending" | "active" | "ended"

    protected Question(String questionId, String sessionId, String text, String answerKey, String rubric) {
        if (text == null || text.isBlank()) {
            throw new IllegalArgumentException("Question text must not be empty.");
        }
        this.questionId = questionId;
        this.sessionId = sessionId;
        this.text = text;
        this.answerKey = answerKey;
        this.rubric = rubric;
        this.status = "pending";
    }

    /**
     * Polymorphic evaluation hook. The answer text format differs per
     * question type (option letter vs free text), so each subclass decides
     * what CORRECT / PARTIAL / INCORRECT means.
     */
    public abstract String evaluateAnswer(String answerText);

    /** True when this question accepts a submission right now. */
    public boolean acceptsSubmissions() {
        return "active".equals(status);
    }

    public String getQuestionId() { return questionId; }
    public String getSessionId() { return sessionId; }
    public String getText() { return text; }
    public String getAnswerKey() { return answerKey; }
    public String getRubric() { return rubric; }
    public String getStatus() { return status; }
    public abstract String getType();

    public void setText(String text) { this.text = text; }
    public void setStatus(String status) { this.status = status; }
}
