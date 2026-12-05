package exceptions;

/** This classroom session is closed and no longer accepts participants or submissions. */
public class SessionClosedException extends Exception {
    public SessionClosedException(String message) { super(message); }
}
