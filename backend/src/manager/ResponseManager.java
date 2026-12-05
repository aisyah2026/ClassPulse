package manager;

import model.StudentResponse;
import model.Question;
import exceptions.DuplicateResponseException;
import exceptions.InvalidQuestionException;
import exceptions.InvalidResponseException;
import exceptions.ResponseNotFoundException;
import exceptions.SessionClosedException;

import java.util.Arrays;

/**
 * Manages anonymised responses. Plain array + counter (no Collections).
 * Enforces: ended questions reject submissions, confidence is required,
 * duplicate submissions per participant are rejected, and every accepted
 * response is preliminarily evaluated via the question's polymorphic
 * evaluateAnswer() method.
 */
public class ResponseManager {
    public static final int MAX_RESPONSES = 20000;

    private final StudentResponse[] responses = new StudentResponse[MAX_RESPONSES];
    private int responseCount = 0;

    private long idSequence = 0;

    /**
     * Validates and stores a response. Evaluates it polymorphically through
     * the Question reference (MCQ vs short-answer behaviour selected at runtime).
     * sessionStatus is passed in by the caller so an ended session rejects
     * submissions even while one of its questions is still marked active.
     */
    public synchronized StudentResponse submit(Question question, String sessionId, String sessionStatus,
                                               String participantId, String answerText,
                                               String confidence, long now)
            throws InvalidResponseException, DuplicateResponseException,
                   InvalidQuestionException, SessionClosedException {
        if (question == null) throw new InvalidQuestionException("Question is required.");
        if (sessionStatus != null && !"active".equals(sessionStatus)) {
            throw new SessionClosedException("This session has ended and no longer accepts responses.");
        }
        if (!question.acceptsSubmissions()) {
            throw new SessionClosedException("This question has ended and no longer accepts responses.");
        }
        if (!question.getSessionId().equals(sessionId)) {
            throw new InvalidQuestionException("Question does not belong to this session.");
        }
        if (answerText == null || answerText.isBlank()) {
            throw new InvalidResponseException("An answer is required.");
        }
        if (!StudentResponse.isValidConfidence(confidence)) {
            throw new InvalidResponseException("A valid confidence level is required.");
        }
        if (hasResponded(question.getQuestionId(), participantId)) {
            throw new DuplicateResponseException("You have already answered this question.");
        }
        if (responseCount >= MAX_RESPONSES) {
            throw new InvalidResponseException("Response storage is full.");
        }

        String responseId = "rsp-" + String.format("%06d", ++idSequence);
        StudentResponse response = new StudentResponse(responseId, question.getQuestionId(),
                sessionId, participantId, answerText.trim(), confidence, now);
        // Polymorphic preliminary evaluation (MCQ: definitive; short: keyword-based).
        response.setPreliminaryResult(question.evaluateAnswer(response.getAnswerText()));
        responses[responseCount++] = response;
        return response;
    }

    public synchronized boolean hasResponded(String questionId, String participantId) {
        for (int i = 0; i < responseCount; i++) {
            if (responses[i].getQuestionId().equals(questionId)
                    && responses[i].getParticipantId().equals(participantId)) {
                return true;
            }
        }
        return false;
    }

    public synchronized StudentResponse findById(String responseId) throws ResponseNotFoundException {
        for (int i = 0; i < responseCount; i++) {
            if (responses[i].getResponseId().equals(responseId)) return responses[i];
        }
        throw new ResponseNotFoundException("Response '" + responseId + "' does not exist.");
    }

    /** Returns responses for a question as a plain array (anonymised by design). */
    public synchronized StudentResponse[] listByQuestion(String questionId) {
        StudentResponse[] temp = new StudentResponse[responseCount];
        int count = 0;
        for (int i = 0; i < responseCount; i++) {
            if (responses[i].getQuestionId().equals(questionId)) temp[count++] = responses[i];
        }
        return Arrays.copyOf(temp, count);
    }

    public synchronized int countByQuestion(String questionId) {
        int count = 0;
        for (int i = 0; i < responseCount; i++) {
            if (responses[i].getQuestionId().equals(questionId)) count++;
        }
        return count;
    }

    /** Counts all responses submitted within a session. */
    public synchronized int countBySession(String sessionId) {
        int count = 0;
        for (int i = 0; i < responseCount; i++) {
            if (responses[i].getSessionId().equals(sessionId)) count++;
        }
        return count;
    }

    public synchronized int getResponseCount() { return responseCount; }

    // ---------------- persistence support (Part 3) ----------------

    /** Restores one response during startup loading; false on duplicate id. */
    public synchronized boolean restoreResponse(StudentResponse response) {
        for (int i = 0; i < responseCount; i++) {
            if (responses[i].getResponseId().equals(response.getResponseId())) return false;
        }
        if (responseCount >= MAX_RESPONSES) return false;
        responses[responseCount++] = response;
        // Keep the id sequence ahead of restored ids (format: rsp-NNNNNN).
        try {
            long numeric = Long.parseLong(response.getResponseId().substring(4));
            if (numeric > idSequence) idSequence = numeric;
        } catch (NumberFormatException ignored) {
            // non-standard id — sequence stays unchanged
        }
        return true;
    }

    /** Advances the id sequence past restored ids so new ids never collide. */
    public synchronized void ensureIdSequence(long lastId) {
        if (lastId > idSequence) idSequence = lastId;
    }


    /** Snapshot of stored responses for saving. */
    public synchronized StudentResponse[] getAll() {
        StudentResponse[] copy = new StudentResponse[responseCount];
        for (int i = 0; i < responseCount; i++) copy[i] = responses[i];
        return copy;
    }
}
