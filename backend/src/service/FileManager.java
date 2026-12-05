package service;

import manager.AccountManager;
import manager.ParticipantManager;
import manager.QuestionManager;
import manager.ResponseManager;
import manager.SessionManager;
import model.ClassroomSession;
import model.MultipleChoiceQuestion;
import model.Participant;
import model.Question;
import model.ShortAnswerQuestion;
import model.StudentResponse;
import model.TeacherAccount;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.List;

/**
 * Text-file persistence for ClassPulse (Java File I/O, Part 3).
 *
 * Record format: one record per line, fields separated by '|', MCQ options
 * inside their field separated by '~'. User text is backslash-escaped so
 * neither separator nor line breaks can ever appear raw in stored content
 * (see escape/unescape). Because escaped text contains no raw separators,
 * fields can be split naively and unambiguously.
 *
 * Files (backend/data/): accounts.txt, sessions.txt, participants.txt,
 * questions.txt, responses.txt.
 *
 * Saves rewrite the whole file atomically (write temp file, then move), so a
 * crash mid-save cannot overwrite good data. Loading validates every record;
 * malformed lines are reported and skipped, never crash the app.
 *
 * Note on ArrayList: used ONLY as a transient line buffer while reading a
 * file, never as storage for application objects — managers remain plain
 * arrays with counters (FOP requirement).
 */
public class FileManager {
    static final char FIELD_SEP = '|';  // between record fields
    static final char UNIT_SEP = '~';   // between MCQ options within one field
    static final char ESC = '\\';

    private final Path dataDir;
    private final Path accountsFile;
    private final Path sessionsFile;
    private final Path participantsFile;
    private final Path questionsFile;
    private final Path responsesFile;

    private final List<String> loadWarnings = new ArrayList<>();

    public FileManager(String dataDirPath) {
        this.dataDir = Path.of(dataDirPath);
        this.accountsFile = dataDir.resolve("accounts.txt");
        this.sessionsFile = dataDir.resolve("sessions.txt");
        this.participantsFile = dataDir.resolve("participants.txt");
        this.questionsFile = dataDir.resolve("questions.txt");
        this.responsesFile = dataDir.resolve("responses.txt");
    }

    // ---------------- escaping ----------------

    /**
     * Escapes user-entered text so stored content never contains a raw
     * separator or line break: '\' -> '\\', '|' -> '\p', '~' -> backslash+u,
     * '\n' -> backslash+n, '\r' -> backslash+r.
     */
    public static String escape(String text) {
        if (text == null) return "";
        StringBuilder sb = new StringBuilder(text.length() + 8);
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            switch (c) {
                case ESC: sb.append(ESC).append(ESC); break;
                case FIELD_SEP: sb.append(ESC).append('p'); break;
                case UNIT_SEP: sb.append(ESC).append('u'); break;
                case '\n': sb.append(ESC).append('n'); break;
                case '\r': sb.append(ESC).append('r'); break;
                default: sb.append(c);
            }
        }
        return sb.toString();
    }

    public static String unescape(String text) {
        StringBuilder sb = new StringBuilder(text.length());
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (c != ESC) { sb.append(c); continue; }
            if (i + 1 >= text.length()) {
                throw new IllegalArgumentException("truncated escape sequence");
            }
            char code = text.charAt(++i);
            switch (code) {
                case ESC: sb.append(ESC); break;
                case 'p': sb.append(FIELD_SEP); break;
                case 'u': sb.append(UNIT_SEP); break;
                case 'n': sb.append('\n'); break;
                case 'r': sb.append('\r'); break;
                default:
                    throw new IllegalArgumentException("unknown escape sequence \"\\" + code + "\"");
            }
        }
        return sb.toString();
    }

    /** Splits a record line into fields on the raw separator (always safe post-escaping). */
    static String[] splitFields(String line) {
        return line.split("\\" + FIELD_SEP, -1);
    }

    private static String joinFields(String... fields) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < fields.length; i++) {
            if (i > 0) sb.append(FIELD_SEP);
            sb.append(fields[i]);
        }
        return sb.toString();
    }

    // ---------------- file setup ----------------

    /** Creates the data directory and any missing data files. Existing files are untouched. */
    public void ensureFiles() throws IOException {
        Files.createDirectories(dataDir);
        Path[] files = {accountsFile, sessionsFile, participantsFile, questionsFile, responsesFile};
        for (Path file : files) {
            if (!Files.exists(file)) {
                Files.createFile(file);
                System.out.println("[FileManager] created " + file.getFileName());
            }
        }
    }

    public List<String> getLoadWarnings() { return loadWarnings; }

    // ---------------- save (full rewrite, atomic) ----------------

    public synchronized void saveAccounts(AccountManager am) throws IOException {
        TeacherAccount[] accounts = am.getAll();
        List<String> lines = new ArrayList<>();
        for (int i = 0; i < accounts.length; i++) {
            TeacherAccount a = accounts[i];
            lines.add(joinFields(a.getTeacherId(), escape(a.getFullName()),
                    escape(a.getEmail()), a.getSalt(), a.getPasswordHash()));
        }
        atomicWrite(accountsFile, lines);
    }

    public synchronized void saveSessions(SessionManager sm) throws IOException {
        ClassroomSession[] sessions = sm.getAll();
        List<String> lines = new ArrayList<>();
        for (int i = 0; i < sessions.length; i++) {
            ClassroomSession s = sessions[i];
            lines.add(joinFields(s.getSessionId(), s.getJoinCode(), escape(s.getTitle()),
                    escape(s.getCourse()), s.getTeacherId(), String.valueOf(s.getCreatedAt()), s.getStatus()));
        }
        atomicWrite(sessionsFile, lines);
    }

    public synchronized void saveParticipants(ParticipantManager pm) throws IOException {
        Participant[] participants = pm.getAll();
        List<String> lines = new ArrayList<>();
        for (int i = 0; i < participants.length; i++) {
            Participant p = participants[i];
            lines.add(joinFields(p.getParticipantId(), p.getSessionId(), String.valueOf(p.getJoinedAt())));
        }
        // Participation tokens: an optional 4th escaped field keeps the browser
        // re-join binding stable across restarts (records without one stay valid).
        String[][] bindings = pm.getAllTokenBindings();
        for (int i = 0; i < bindings.length; i++) {
            for (int j = 0; j < participants.length; j++) {
                if (participants[j].getParticipantId().equals(bindings[i][1])) {
                    lines.set(j, joinFields(participants[j].getParticipantId(), participants[j].getSessionId(),
                            String.valueOf(participants[j].getJoinedAt()), escape(bindings[i][0])));
                    break;
                }
            }
        }
        atomicWrite(participantsFile, lines);
    }

    public synchronized void saveQuestions(QuestionManager qm) throws IOException {
        Question[] questions = qm.getAll();
        List<String> lines = new ArrayList<>();
        for (int i = 0; i < questions.length; i++) {
            Question q = questions[i];
            String options = "";
            if (q instanceof MultipleChoiceQuestion) {
                String[] opts = ((MultipleChoiceQuestion) q).getOptions();
                StringBuilder sb = new StringBuilder();
                for (int j = 0; j < opts.length; j++) {
                    if (j > 0) sb.append(UNIT_SEP);
                    sb.append(escape(opts[j]));
                }
                options = sb.toString();
            }
            lines.add(joinFields(q.getQuestionId(), q.getSessionId(), q.getType(),
                    escape(q.getText()), options, escape(q.getAnswerKey()), escape(q.getRubric()), q.getStatus()));
        }
        atomicWrite(questionsFile, lines);
    }

    public synchronized void saveResponses(ResponseManager rm) throws IOException {
        StudentResponse[] responses = rm.getAll();
        List<String> lines = new ArrayList<>();
        for (int i = 0; i < responses.length; i++) {
            StudentResponse r = responses[i];
            lines.add(joinFields(r.getResponseId(), r.getQuestionId(), r.getSessionId(),
                    r.getParticipantId(), escape(r.getAnswerText()), escape(r.getConfidence()),
                    String.valueOf(r.getSubmittedAt()), r.getPreliminaryResult()));
        }
        atomicWrite(responsesFile, lines);
    }

    /** Writes all lines atomically: temp file in the same dir, then move-replace. */
    private void atomicWrite(Path file, List<String> lines) throws IOException {
        Files.createDirectories(dataDir);
        Path temp = dataDir.resolve(file.getFileName() + ".tmp");
        Files.write(temp, lines, StandardCharsets.UTF_8,
                StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING);
        Files.move(temp, file, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
    }

    private List<String> readLines(Path file) throws IOException {
        if (!Files.exists(file)) return new ArrayList<>();
        return Files.readAllLines(file, StandardCharsets.UTF_8);
    }

    // ---------------- load with validation ----------------

    /** Loads accounts. Skips (and reports) malformed lines; tolerates duplicate-id corruption. */
    public void loadAccounts(AccountManager am) throws IOException {
        int lineNumber = 0;
        for (String raw : readLines(accountsFile)) {
            lineNumber++;
            if (raw.isBlank()) continue;
            try {
                String[] f = splitFields(raw);
                if (f.length != 5) throw new IllegalArgumentException("expected 5 fields, got " + f.length);
                String id = unescape(f[0]);
                String fullName = unescape(f[1]);
                String email = unescape(f[2]);
                String salt = f[3];
                String hash = f[4];
                if (id.isBlank() || email.isBlank() || salt.length() != 32 || hash.length() != 64) {
                    throw new IllegalArgumentException("invalid id/email/salt/hash format");
                }
                if (!am.restoreAccount(new TeacherAccount(id, fullName, email, hash, salt))) {
                    loadWarnings.add("accounts.txt line " + lineNumber + ": duplicate id '" + id + "' — first occurrence kept.");
                }
            } catch (Exception e) {
                loadWarnings.add("accounts.txt line " + lineNumber + ": skipped corrupted record (" + e.getMessage() + ").");
            }
        }
    }

    public void loadSessions(SessionManager sm) throws IOException {
        int lineNumber = 0;
        for (String raw : readLines(sessionsFile)) {
            lineNumber++;
            if (raw.isBlank()) continue;
            try {
                String[] f = splitFields(raw);
                if (f.length != 7) throw new IllegalArgumentException("expected 7 fields, got " + f.length);
                String id = unescape(f[0]);
                String joinCode = f[1];
                String title = unescape(f[2]);
                String course = unescape(f[3]);
                String teacherId = unescape(f[4]);
                long createdAt = Long.parseLong(f[5]);
                String status = f[6];
                if (id.isBlank() || teacherId.isBlank()
                        || joinCode == null || joinCode.length() != 6
                        || !joinCode.matches("[A-Z2-9]{6}")
                        || (!"active".equals(status) && !"ended".equals(status))) {
                    throw new IllegalArgumentException("invalid session fields");
                }
                ClassroomSession restored = new ClassroomSession(id, joinCode, title, course, teacherId, createdAt);
                restored.setStatus(status);
                manager.SessionManager.RestoreResult result = sm.restoreSession(restored);
                if (result == manager.SessionManager.RestoreResult.DUPLICATE_ID) {
                    loadWarnings.add("sessions.txt line " + lineNumber + ": duplicate id '" + id + "' — first occurrence kept.");
                } else if (result == manager.SessionManager.RestoreResult.DUPLICATE_JOIN_CODE) {
                    loadWarnings.add("sessions.txt line " + lineNumber + ": duplicate join code '" + joinCode
                            + "' (session '" + id + "' skipped).");
                }
            } catch (Exception e) {
                loadWarnings.add("sessions.txt line " + lineNumber + ": skipped corrupted record (" + e.getMessage() + ").");
            }
        }
    }

    public void loadParticipants(ParticipantManager pm, SessionManager sm) throws IOException {
        int lineNumber = 0;
        for (String raw : readLines(participantsFile)) {
            lineNumber++;
            if (raw.isBlank()) continue;
            try {
                String[] f = splitFields(raw);
                // 3 fields = legacy record without a participation token; 4 = with token.
                if (f.length != 3 && f.length != 4) {
                    throw new IllegalArgumentException("expected 3 or 4 fields, got " + f.length);
                }
                String id = unescape(f[0]);
                String sessionId = unescape(f[1]);
                long joinedAt = Long.parseLong(f[2]);
                if (id.isBlank() || !id.matches("p-[a-f0-9]{6}")) {
                    throw new IllegalArgumentException("invalid participant id");
                }
                if (!sessionExists(sm, sessionId)) {
                    loadWarnings.add("participants.txt line " + lineNumber + ": session '" + sessionId
                            + "' unknown (orphan participant skipped).");
                    continue;
                }
                if (pm.restoreParticipant(new Participant(id, sessionId, joinedAt))) {
                    if (f.length == 4) {
                        String token = unescape(f[3]);
                        if (!token.isBlank()) {
                            pm.bindToken(id, token);
                        }
                    }
                } else {
                    loadWarnings.add("participants.txt line " + lineNumber + ": duplicate id '" + id + "'.");
                }
            } catch (Exception e) {
                loadWarnings.add("participants.txt line " + lineNumber + ": skipped corrupted record (" + e.getMessage() + ").");
            }
        }
    }

    public void loadQuestions(QuestionManager qm, SessionManager sm) throws IOException {
        int lineNumber = 0;
        for (String raw : readLines(questionsFile)) {
            lineNumber++;
            if (raw.isBlank()) continue;
            try {
                String[] f = splitFields(raw);
                if (f.length != 8) throw new IllegalArgumentException("expected 8 fields, got " + f.length);
                String id = unescape(f[0]);
                String sessionId = unescape(f[1]);
                String type = f[2];
                String text = unescape(f[3]);
                String optionsRaw = f[4];
                String answerKey = unescape(f[5]);
                String rubric = unescape(f[6]);
                String status = f[7];
                if (id.isBlank() || text.isBlank()
                        || (!"pending".equals(status) && !"active".equals(status) && !"ended".equals(status))) {
                    throw new IllegalArgumentException("invalid question fields");
                }
                if (!sessionExists(sm, sessionId)) {
                    loadWarnings.add("questions.txt line " + lineNumber + ": session '" + sessionId
                            + "' unknown (orphan question skipped).");
                    continue;
                }
                Question q;
                if ("mcq".equals(type)) {
                    String[] optionParts = optionsRaw.split("\\" + UNIT_SEP, -1);
                    if (optionParts.length != MultipleChoiceQuestion.OPTION_COUNT) {
                        throw new IllegalArgumentException("expected 4 options, got " + optionParts.length);
                    }
                    String[] options = new String[MultipleChoiceQuestion.OPTION_COUNT];
                    for (int i = 0; i < options.length; i++) options[i] = unescape(optionParts[i]);
                    q = new MultipleChoiceQuestion(id, sessionId, text, options, answerKey, rubric);
                } else if ("short".equals(type)) {
                    q = new ShortAnswerQuestion(id, sessionId, text, answerKey, rubric);
                } else {
                    throw new IllegalArgumentException("unknown question type '" + type + "'");
                }
                q.setStatus(status);
                if (!qm.restoreQuestion(q)) {
                    loadWarnings.add("questions.txt line " + lineNumber + ": duplicate id '" + id + "'.");
                }
            } catch (Exception e) {
                loadWarnings.add("questions.txt line " + lineNumber + ": skipped corrupted record (" + e.getMessage() + ").");
            }
        }
    }

    public void loadResponses(ResponseManager rm, QuestionManager qm, SessionManager sm) throws IOException {
        int lineNumber = 0;
        for (String raw : readLines(responsesFile)) {
            lineNumber++;
            if (raw.isBlank()) continue;
            try {
                String[] f = splitFields(raw);
                if (f.length != 8) throw new IllegalArgumentException("expected 8 fields, got " + f.length);
                String id = unescape(f[0]);
                String questionId = unescape(f[1]);
                String sessionId = unescape(f[2]);
                String participantId = unescape(f[3]);
                String answerText = unescape(f[4]);
                String confidence = unescape(f[5]);
                long submittedAt = Long.parseLong(f[6]);
                String preliminaryResult = f[7];
                if (id.isBlank() || participantId.isBlank()
                        || !StudentResponse.isValidConfidence(confidence)
                        || (!Question.RESULT_CORRECT.equals(preliminaryResult)
                            && !Question.RESULT_PARTIAL.equals(preliminaryResult)
                            && !Question.RESULT_INCORRECT.equals(preliminaryResult))) {
                    throw new IllegalArgumentException("invalid response fields");
                }
                if (!sessionExists(sm, sessionId)) {
                    loadWarnings.add("responses.txt line " + lineNumber + ": session '" + sessionId
                            + "' unknown (orphan response skipped).");
                    continue;
                }
                boolean questionKnown = false;
                String questionSessionId = null;
                try {
                    Question question = qm.findById(questionId);
                    questionKnown = true;
                    questionSessionId = question.getSessionId();
                } catch (Exception ignored) {
                    // question might belong to a skipped/orphan record
                }
                if (!questionKnown) {
                    loadWarnings.add("responses.txt line " + lineNumber + ": question '" + questionId
                            + "' unknown (orphan response skipped).");
                    continue;
                }
                // Cross-check: the response's session must match its question's session.
                if (!sessionId.equals(questionSessionId)) {
                    loadWarnings.add("responses.txt line " + lineNumber + ": session '" + sessionId
                            + "' does not match question '" + questionId + "' (inconsistent response skipped).");
                    continue;
                }
                StudentResponse r = new StudentResponse(id, questionId, sessionId, participantId,
                        answerText, confidence, submittedAt);
                r.setPreliminaryResult(preliminaryResult);
                if (!rm.restoreResponse(r)) {
                    loadWarnings.add("responses.txt line " + lineNumber + ": duplicate id '" + id + "'.");
                }
            } catch (Exception e) {
                loadWarnings.add("responses.txt line " + lineNumber + ": skipped corrupted record (" + e.getMessage() + ").");
            }
        }
    }

    private boolean sessionExists(SessionManager sm, String sessionId) {
        try {
            sm.findById(sessionId);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
