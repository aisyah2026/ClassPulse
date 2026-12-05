package model;

/**
 * Registration / login request payload (plaintext credentials in transit only).
 * Never persisted; AccountManager hashes immediately upon registration.
 */
public class TeacherLogin {
    private String fullName;   // registration only
    private String email;
    private String password;

    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getPassword() { return password; }

    public void setFullName(String fullName) { this.fullName = fullName; }
    public void setEmail(String email) { this.email = email; }
    public void setPassword(String password) { this.password = password; }
}
