package exceptions;

/** The requested response could not be found. */
public class ResponseNotFoundException extends Exception {
    public ResponseNotFoundException(String message) { super(message); }
}
