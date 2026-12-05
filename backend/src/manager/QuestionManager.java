package manager;

import model.Question;
import model.MultipleChoiceQuestion;
import model.ShortAnswerQuestion;
import exceptions.InvalidQuestionException;
import exceptions.InvalidSessionException;

import java.util.Arrays;

/**
 * Manages questions. Plain array + counter (no Collections).
 * Enforces: one active question per session; questions belong to a session.
 * The evaluateAnswer() calls here demonstrate runtime polymorphism —
 * callers only hold Question references.
 */
public class QuestionManager {
    public static final int MAX_QUESTIONS = 2000;

    private final Question[] questions = new Question[MAX_QUESTIONS];
    private int questionCount = 0;
    private long idSequence = 0;

    public synchronized Question createQuestion(String sessionId, String type, String text,
                                                String[] options, String answerKey, String rubric)
            throws InvalidQuestionException, InvalidSessionException {
        if (sessionId == null || sessionId.isBlank()) {
            throw new InvalidSessionException("A question must belong to a valid session.");
        }
        if (questionCount >= MAX_QUESTIONS) {
            throw new InvalidQuestionException("Question storage is full.");
        }
        // Sequential from a monotonic sequence so restored IDs are never reused.
        String id = "q-" + String.format("%05d", ++idSequence);
        Question question;
        if ("mcq".equals(type)) {
            question = new MultipleChoiceQuestion(id, sessionId, text, options, answerKey, rubric);
        } else if ("short".equals(type)) {
            question = new ShortAnswerQuestion(id, sessionId, text, answerKey, rubric);
        } else {
            throw new InvalidQuestionException("Unknown question type: " + type);
        }
        questions[questionCount++] = question;
        return question;
    }

    public synchronized Question findById(String questionId) throws InvalidQuestionException {
        for (int i = 0; i < questionCount; i++) {
            if (questions[i].getQuestionId().equals(questionId)) return questions[i];
        }
        throw new InvalidQuestionException("Question '" + questionId + "' does not exist.");
    }

    /** Launches a question, ending any other active question in the same session. */
    public synchronized Question launchQuestion(String questionId)
            throws InvalidQuestionException, InvalidSessionException {
        Question question = findById(questionId);
        // Business rule: only one active question per session.
        Question current = findActiveBySession(question.getSessionId());
        if (current != null && !current.getQuestionId().equals(questionId)) {
            current.setStatus("ended");
        }
        question.setStatus("active");
        return question;
    }

    public synchronized Question endQuestion(String questionId) throws InvalidQuestionException {
        Question question = findById(questionId);
        question.setStatus("ended");
        return question;
    }

    /** Ends every active question of a session (used when a session is ended). */
    public synchronized void endActiveQuestionsForSession(String sessionId) {
        for (int i = 0; i < questionCount; i++) {
            if (questions[i].getSessionId().equals(sessionId) && questions[i].acceptsSubmissions()) {
                questions[i].setStatus("ended");
            }
        }
    }

    /** Returns the currently active question of a session, or null. */
    public synchronized Question findActiveBySession(String sessionId) {
        for (int i = 0; i < questionCount; i++) {
            if (questions[i].getSessionId().equals(sessionId) && questions[i].acceptsSubmissions()) {
                return questions[i];
            }
        }
        return null;
    }

    /** Returns questions of a session as a plain array. */
    public synchronized Question[] listBySession(String sessionId) {
        Question[] temp = new Question[questionCount];
        int count = 0;
        for (int i = 0; i < questionCount; i++) {
            if (questions[i].getSessionId().equals(sessionId)) temp[count++] = questions[i];
        }
        return Arrays.copyOf(temp, count);
    }

    public synchronized int getQuestionCount() { return questionCount; }

    // ---------------- persistence support (Part 3) ----------------

    /** Restores one question during startup loading; false on duplicate id. */
    public synchronized boolean restoreQuestion(Question question) {
        for (int i = 0; i < questionCount; i++) {
            if (questions[i].getQuestionId().equals(question.getQuestionId())) return false;
        }
        if (questionCount >= MAX_QUESTIONS) return false;
        questions[questionCount++] = question;
        // Keep the id sequence ahead of restored ids (format: q-NNNNN).
        try {
            long numeric = Long.parseLong(question.getQuestionId().substring(2));
            if (numeric > idSequence) idSequence = numeric;
        } catch (NumberFormatException ignored) {
            // non-standard id — sequence stays unchanged
        }
        return true;
    }

    /** Snapshot of stored questions for saving. */
    public synchronized Question[] getAll() {
        Question[] copy = new Question[questionCount];
        for (int i = 0; i < questionCount; i++) copy[i] = questions[i];
        return copy;
    }
}
