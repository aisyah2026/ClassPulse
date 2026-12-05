package exceptions;

/** The submitted response is invalid (missing answer or unsupported format). */
public class InvalidResponseException extends Exception {
    public InvalidResponseException(String message) { super(message); }
}
