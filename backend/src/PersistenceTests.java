import exceptions.InvalidResponseException;
import manager.AccountManager;
import manager.ParticipantManager;
import manager.QuestionManager;
import manager.ResponseManager;
import manager.SessionManager;
import model.ClassroomSession;
import model.Participant;
import model.Question;
import model.StudentResponse;
import model.TeacherAccount;
import model.TeacherLogin;
import service.FileManager;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

/**
 * Part 3 persistence tests. Uses a temp data directory; covers file creation,
 * save/load round-trips, escaping, corrupt-record handling, counter accuracy,
 * and an id-collision check that simulates restart behaviour.
 * Run: java -cp "target/classes;<gson.jar>" PersistenceTests
 */
public class PersistenceTests {
    static int passed = 0;
    static int failed = 0;

    public static void main(String[] args) throws Exception {
        Path dir = Files.createTempDirectory("classpulse-test");
        FileManager fm = new FileManager(dir.toString());

        testFileCreation(fm, dir);
        TeacherAccount account = testAccountRoundTrip(fm, dir);
        ClassroomSession session = testSessionRoundTrip(fm, dir);
        testParticipantRoundTrip(fm, dir, session);
        testQuestionAndResponseRoundTrip(fm, dir, session);
        testEscaping(fm, dir, session);
        testCorruptRecords(fm);
        testIdCollisionAfterRestore(fm, dir);

        System.out.println("\n==============================");
        System.out.println("PASSED: " + passed + "   FAILED: " + failed);
        System.out.println("temp data dir: " + dir);
        if (failed > 0) System.exit(1);
    }

    static void check(String name, boolean condition) {
        if (condition) { passed++; System.out.println("[PASS] " + name); }
        else { failed++; System.out.println("[FAIL] " + name); }
    }

    // 1. files created
    static void testFileCreation(FileManager fm, Path dir) throws Exception {
        fm.ensureFiles();
        for (String name : new String[]{"accounts.txt", "sessions.txt", "participants.txt", "questions.txt", "responses.txt"}) {
            check(name + " created", Files.exists(dir.resolve(name)));
        }
        fm.ensureFiles(); // second call must not overwrite
        check("ensureFiles idempotent", Files.size(dir.resolve("accounts.txt")) == 0);
    }

    // 2-3. account save + load (login works after restore)
    static TeacherAccount testAccountRoundTrip(FileManager fm, Path dir) throws Exception {
        AccountManager am1 = new AccountManager();
        TeacherLogin req = new TeacherLogin();
        req.setFullName("Dr. Persist"); req.setEmail("p@um.edu.my"); req.setPassword("hunter2");
        TeacherAccount a = am1.register(req);
        fm.saveAccounts(am1);

        // fresh manager = simulated restart
        AccountManager am2 = new AccountManager();
        fm.loadAccounts(am2);
        check("account restored into fresh manager", am2.getAccountCount() == 1);
        TeacherLogin login = new TeacherLogin();
        login.setEmail("p@um.edu.my"); login.setPassword("hunter2");
        check("restored account accepts correct password", am2.login(login) != null);
        login.setPassword("wrong!!");
        check("restored account rejects wrong password", am2.login(login) == null);

        String raw = Files.readString(dir.resolve("accounts.txt"));
        check("plaintext password never in file", !raw.contains("hunter2"));
        return a;
    }

    // 4. session save + load + ownership + join code
    static ClassroomSession testSessionRoundTrip(FileManager fm, Path dir) throws Exception {
        SessionManager sm1 = new SessionManager();
        ClassroomSession s = sm1.createSession("tch-0001", "Week 7 ~ Arrays", "FOP WIX1002", 42L);
        fm.saveSessions(sm1);

        SessionManager sm2 = new SessionManager();
        fm.loadSessions(sm2);
        check("session restored", sm2.getSessionCount() == 1);
        ClassroomSession restored = sm2.findById(s.getSessionId());
        check("session fields preserved", restored.getTitle().equals("Week 7 ~ Arrays")
                && restored.getJoinCode().equals(s.getJoinCode())
                && restored.getTeacherId().equals("tch-0001")
                && restored.getCreatedAt() == 42L && "active".equals(restored.getStatus()));
        check("restored session ownership resolvable",
              sm2.requireOwnership(s.getSessionId(), "tch-0001") == restored);
        check("restored session join code resolves", sm2.findByJoinCode(s.getJoinCode()) == restored);
        return s;
    }

    // 5. participant save + load + counts
    static void testParticipantRoundTrip(FileManager fm, Path dir, ClassroomSession session) throws Exception {
        ParticipantManager pm1 = new ParticipantManager();
        Participant p1 = pm1.join(session, "tok-1", 1L);
        pm1.join(session, "tok-2", 2L);
        fm.saveParticipants(pm1);

        SessionManager sm2 = new SessionManager();
        fm.loadSessions(sm2);
        ParticipantManager pm2 = new ParticipantManager();
        fm.loadParticipants(pm2, sm2);
        check("participants restored", pm2.getParticipantCount() == 2);
        check("participant count per session restored", pm2.countBySession(session.getSessionId()) == 2);
        // Token binding survives the save/load round-trip: the same browser
        // token must resolve to the SAME participant after a restart.
        Participant resolved = pm2.findByToken(session.getSessionId(), "tok-1");
        check("token binding restored (re-join is idempotent)",
              resolved != null && resolved.getParticipantId().equals(p1.getParticipantId()));
    }

    // 6-7. question + response save/load, evaluation result preserved, id sequence advances
    static void testQuestionAndResponseRoundTrip(FileManager fm, Path dir, ClassroomSession session) throws Exception {
        QuestionManager qm1 = new QuestionManager();
        ResponseManager rm1 = new ResponseManager();
        String[] options = {"opt~A", "opt|B", "opt C", "opt\nD"}; // nasty text on purpose
        Question mcq = qm1.createQuestion(session.getSessionId(), "mcq", "Pick ~one~?", options, "B", "teacher note ~ kept");
        Question shortQ = qm1.createQuestion(session.getSessionId(), "short", "Explain counters",
                null, "counter tracks elements stored", "must mention tracking");
        qm1.launchQuestion(mcq.getQuestionId());
        StudentResponse r = rm1.submit(mcq, session.getSessionId(), "active", "p-aaaaaa", "B", "Very confident", 7L);
        fm.saveQuestions(qm1);
        fm.saveResponses(rm1);

        // simulate restart: fresh managers, reload sessions first (relationship validation)
        SessionManager sm2 = new SessionManager();
        fm.loadSessions(sm2);
        QuestionManager qm2 = new QuestionManager();
        fm.loadQuestions(qm2, sm2);
        ResponseManager rm2 = new ResponseManager();
        fm.loadResponses(rm2, qm2, sm2);

        check("questions restored", qm2.getQuestionCount() == 2);
        Question restoredMcq = qm2.findById(mcq.getQuestionId());
        check("mcq options preserved through escaping",
              restoredMcq instanceof model.MultipleChoiceQuestion
              && ((model.MultipleChoiceQuestion) restoredMcq).getOption(0).equals("opt~A")
              && ((model.MultipleChoiceQuestion) restoredMcq).getOption(1).equals("opt|B")
              && ((model.MultipleChoiceQuestion) restoredMcq).getOption(3).equals("opt\nD"));
        check("question status (active) restored", restoredMcq.getStatus().equals("active"));
        check("mcq answer-key note (rubric) restored", restoredMcq.getRubric().equals("teacher note ~ kept"));
        Question restoredShort = qm2.findById(shortQ.getQuestionId());
        check("short-answer rubric preserved", restoredShort.getRubric().equals("must mention tracking"));

        check("responses restored", rm2.getResponseCount() == 1);
        StudentResponse restored = rm2.findById(r.getResponseId());
        check("response content + confidence preserved",
              restored.getAnswerText().equals("B") && restored.getConfidence().equals("Very confident"));
        check("stored preliminary result preserved (not re-evaluated)",
              Question.RESULT_CORRECT.equals(restored.getPreliminaryResult()));

        // id sequence must continue after the restored id (no collision on next submit)
        qm2.launchQuestion(mcq.getQuestionId());
        StudentResponse next = rm2.submit(restoredMcq, session.getSessionId(), "active", "p-bbbbbb", "A", "Not sure", 9L);
        check("new response id does not collide after restore",
              !next.getResponseId().equals(r.getResponseId()));
    }

    // escaping: user text containing delimiters and newlines round-trips exactly
    static void testEscaping(FileManager fm, Path dir, ClassroomSession session) throws Exception {
        String nasty = "line1\nline2 ~ tilde | pipe ~~ double ~9 unknown";
        String escaped = FileManager.escape(nasty);
        check("escaped text contains no raw separators/newlines",
              !escaped.contains("\n") && !escaped.contains("\r"));
        check("escape/unescape round-trip", FileManager.unescape(escaped).equals(nasty));
        check("escape is idempotent-safe (no double expansion)",
              FileManager.unescape(FileManager.unescape(escaped)).equals(nasty));

        boolean badEscapeThrows = false;
        try { FileManager.unescape("abc\\qdef"); } catch (IllegalArgumentException e) { badEscapeThrows = true; }
        check("unknown escape sequence rejected", badEscapeThrows);
    }

    // 9. corrupt records: skipped, reported, app not crashed, counters correct
    static void testCorruptRecords(FileManager fm) throws Exception {
        Path dir = Files.createTempDirectory("classpulse-corrupt");
        String salt = "0123456789abcdef0123456789abcdef";
        String hash = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
        Files.writeString(dir.resolve("accounts.txt"), String.join("\n",
                "tch-0001|Dr Good|good@um.edu.my|" + salt + "|" + hash,
                "not-enough-fields",
                "tch-0002|Bad Hash|bad@um.edu.my|" + salt + "|" + "b".repeat(63),
                "tch-0001|Duplicate|dup@um.edu.my|" + salt + "|" + hash,
                "tch-0003|Dr Bad|bad2@um.edu.my|" + salt + "|" + hash,
                ""));
        AccountManager am = new AccountManager();
        FileManager corruptFm = new FileManager(dir.toString()); // own dir + own warning list
        corruptFm.loadAccounts(am);
        check("valid records loaded despite corruption", am.getAccountCount() == 2);
        check("corrupt/duplicate lines reported", corruptFm.getLoadWarnings().size() >= 3);
        boolean warned = false;
        for (String w : corruptFm.getLoadWarnings()) {
            if (w.contains("accounts.txt line 2") || w.contains("duplicate id 'tch-0001'")) warned = true;
        }
        check("warning names file, line and reason", warned);
    }

    // 10. duplicate-id restore rejected, counters unchanged
    static void testIdCollisionAfterRestore(FileManager fm, Path dir) throws Exception {
        SessionManager sm = new SessionManager();
        ClassroomSession s = sm.createSession("tch-0001", "S", "", 1L);
        boolean dupRejected = sm.restoreSession(
                new ClassroomSession(s.getSessionId(), "ZZZZ99", "dup", "", "tch-0001", 2L))
                != SessionManager.RestoreResult.ACCEPTED;
        check("duplicate session id rejected on restore", dupRejected);
        check("counter unchanged after rejected restore", sm.getSessionCount() == 1);
    }
}
