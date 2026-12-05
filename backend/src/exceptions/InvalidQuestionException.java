package exceptions;

/** The question is invalid or does not belong to a valid session. */
public class InvalidQuestionException extends Exception {
    public InvalidQuestionException(String message) { super(message); }
}
