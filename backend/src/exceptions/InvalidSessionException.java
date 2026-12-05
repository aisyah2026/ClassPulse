package exceptions;

/** Requested session does not exist or is invalid. */
public class InvalidSessionException extends Exception {
    public InvalidSessionException(String message) { super(message); }
}
