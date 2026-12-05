package model;

/**
 * A teacher's account. The password is stored only as a salted hash;
 * the plaintext password never persists in memory after hashing.
 */
public class TeacherAccount {
    private final String teacherId;
    private final String fullName;
    private final String email;
    private final String passwordHash;
    private final String salt;

    public TeacherAccount(String teacherId, String fullName, String email, String passwordHash, String salt) {
        this.teacherId = teacherId;
        this.fullName = fullName;
        this.email = email;
        this.passwordHash = passwordHash;
        this.salt = salt;
    }

    public String getTeacherId() { return teacherId; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public String getSalt() { return salt; }
}
