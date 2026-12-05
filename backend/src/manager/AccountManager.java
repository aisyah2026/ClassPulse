package manager;

import model.TeacherAccount;
import model.TeacherLogin;
import exceptions.InvalidResponseException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.HexFormat;

/**
 * Manages teacher accounts and authentication tokens.
 * Storage is a plain array with a counter (FOP requirement — no Collections).
 * Tokens live only in memory and expire when the backend restarts.
 */
public class AccountManager {
    public static final int MAX_ACCOUNTS = 100;
    public static final int MAX_TOKENS = 200;

    private final TeacherAccount[] accounts = new TeacherAccount[MAX_ACCOUNTS];
    private int accountCount = 0;
    private long idSequence = 0;

    private final String[] tokens = new String[MAX_TOKENS];
    private final String[] tokenTeacherIds = new String[MAX_TOKENS];
    private int tokenCount = 0;

    private static final SecureRandom RANDOM = new SecureRandom();

    // ---------------- password hashing (salted SHA-256) ----------------

    public static String generateSalt() {
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        return HexFormat.of().formatHex(salt);
    }

    public static String hashPassword(String password, String salt) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            digest.update(salt.getBytes(StandardCharsets.UTF_8));
            byte[] hash = digest.digest(password.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            // SHA-256 is guaranteed to exist on every standard JVM
            throw new IllegalStateException("SHA-256 algorithm unavailable", e);
        }
    }

    // ---------------- registration / login ----------------

    /** Registers a teacher. Throws InvalidResponseException on a duplicate email. */
    public synchronized TeacherAccount register(TeacherLogin request)
            throws InvalidResponseException {
        String email = request.getEmail() == null ? "" : request.getEmail().trim().toLowerCase();
        if (request.getFullName() == null || request.getFullName().isBlank()) {
            throw new InvalidResponseException("Full name is required.");
        }
        if (!email.contains("@")) {
            throw new InvalidResponseException("A valid email address is required.");
        }
        if (request.getPassword() == null || request.getPassword().length() < 6) {
            throw new InvalidResponseException("Password must be at least 6 characters.");
        }
        if (findByEmail(email) != null) {
            throw new InvalidResponseException("An account with this email already exists.");
        }
        if (accountCount >= MAX_ACCOUNTS) {
            throw new InvalidResponseException("Account storage is full.");
        }

        String salt = generateSalt();
        String hash = hashPassword(request.getPassword(), salt);
        // Monotonic sequence so restored ids are never reused.
        TeacherAccount account = new TeacherAccount(
                "tch-" + String.format("%04d", ++idSequence),
                request.getFullName().trim(), email, hash, salt);
        accounts[accountCount++] = account;
        return account;
    }

    /** Validates credentials; returns the account or null when they do not match. */
    public synchronized TeacherAccount login(TeacherLogin request) {
        String email = request.getEmail() == null ? "" : request.getEmail().trim().toLowerCase();
        TeacherAccount account = findByEmail(email);
        if (account == null || request.getPassword() == null) return null;
        String candidate = hashPassword(request.getPassword(), account.getSalt());
        // constant-time-ish comparison
        if (!MessageDigest.isEqual(
                candidate.getBytes(StandardCharsets.UTF_8),
                account.getPasswordHash().getBytes(StandardCharsets.UTF_8))) {
            return null;
        }
        return account;
    }

    public synchronized TeacherAccount findByEmail(String email) {
        String normalised = email == null ? "" : email.trim().toLowerCase();
        for (int i = 0; i < accountCount; i++) {
            if (accounts[i].getEmail().equals(normalised)) return accounts[i];
        }
        return null;
    }

    public synchronized TeacherAccount findById(String teacherId) {
        for (int i = 0; i < accountCount; i++) {
            if (accounts[i].getTeacherId().equals(teacherId)) return accounts[i];
        }
        return null;
    }

    // ---------------- authentication tokens ----------------

    /** Issues a random token bound to the teacher. Valid until backend restart. */
    public synchronized String issueToken(String teacherId) {
        if (tokenCount >= MAX_TOKENS) {
            // Recycle the oldest slot rather than fail login.
            for (int i = 1; i < MAX_TOKENS; i++) {
                tokens[i - 1] = tokens[i];
                tokenTeacherIds[i - 1] = tokenTeacherIds[i];
            }
            tokenCount--;
        }
        byte[] bytes = new byte[24];
        RANDOM.nextBytes(bytes);
        String token = HexFormat.of().formatHex(bytes);
        tokens[tokenCount] = token;
        tokenTeacherIds[tokenCount] = teacherId;
        tokenCount++;
        return token;
    }

    /** Resolves a token to its teacher ID, or null when invalid. */
    public synchronized String resolveToken(String token) {
        if (token == null) return null;
        for (int i = 0; i < tokenCount; i++) {
            if (tokens[i].equals(token)) return tokenTeacherIds[i];
        }
        return null;
    }

    /** Removes a token (logout). Returns true when the token existed. */
    public synchronized boolean revokeToken(String token) {
        for (int i = 0; i < tokenCount; i++) {
            if (tokens[i].equals(token)) {
                for (int j = i; j < tokenCount - 1; j++) {
                    tokens[j] = tokens[j + 1];
                    tokenTeacherIds[j] = tokenTeacherIds[j + 1];
                }
                tokens[tokenCount - 1] = null;
                tokenTeacherIds[tokenCount - 1] = null;
                tokenCount--;
                return true;
            }
        }
        return false;
    }

    public synchronized int getAccountCount() { return accountCount; }
    public synchronized int getTokenCount() { return tokenCount; }

    // ---------------- persistence support (Part 3) ----------------

    /**
     * Restores one account during startup loading. Returns false when the id
     * already exists (duplicate detection), leaving the counter unchanged.
     */
    public synchronized boolean restoreAccount(TeacherAccount account) {
        for (int i = 0; i < accountCount; i++) {
            if (accounts[i].getTeacherId().equals(account.getTeacherId())) return false;
        }
        if (accountCount >= MAX_ACCOUNTS) return false;
        accounts[accountCount++] = account;
        // Keep the id sequence ahead of restored ids (format: tch-NNNN).
        try {
            long numeric = Long.parseLong(account.getTeacherId().substring(4));
            if (numeric > idSequence) idSequence = numeric;
        } catch (NumberFormatException ignored) {
            // non-standard id — sequence stays unchanged
        }
        return true;
    }

    /** Snapshot of stored accounts for saving (plain array, no Collections storage). */
    public synchronized TeacherAccount[] getAll() {
        TeacherAccount[] copy = new TeacherAccount[accountCount];
        for (int i = 0; i < accountCount; i++) copy[i] = accounts[i];
        return copy;
    }
}
