package exceptions;

/** This participant has already submitted a response to this question. */
public class DuplicateResponseException extends Exception {
    public DuplicateResponseException(String message) { super(message); }
}
