import exceptions.DuplicateResponseException;
import exceptions.InvalidQuestionException;
import exceptions.InvalidResponseException;
import exceptions.InvalidSessionException;
import exceptions.ResponseNotFoundException;
import exceptions.SessionClosedException;
import manager.AccountManager;
import manager.AnalyticsManager;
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
import model.TeacherLogin;

/**
 * Self-contained test harness for Part 2 (no external test libraries).
 * Run: mvn -q compile exec:java  (or java -cp target/classes BackendTests)
 * Exits non-zero when any check fails.
 */
public class BackendTests {
    static int passed = 0;
    static int failed = 0;

    public static void main(String[] args) throws Exception {
        testRegistrationAndDuplicate();
        testLogin();
        testLogoutAndTokens();
        testSessionCreationAndOwnership();
        testQuestionCreationAndSingleActiveRule();
        testInheritanceAndPolymorphism();
        testStudentJoinAndBusinessRules();
        testArrayCapacity();
        testResponseNotFoundException();
        testAnalytics();

        System.out.println("\n==============================");
        System.out.println("PASSED: " + passed + "   FAILED: " + failed);
        if (failed > 0) System.exit(1);
    }

    static void check(String name, boolean condition) {
        if (condition) { passed++; System.out.println("[PASS] " + name); }
        else { failed++; System.out.println("[FAIL] " + name); }
    }

    // 1. Registration + duplicate
    static void testRegistrationAndDuplicate() throws Exception {
        AccountManager am = new AccountManager();
        TeacherLogin req = new TeacherLogin();
        req.setFullName("Dr. Test"); req.setEmail("Test@um.edu.my"); req.setPassword("secret1");
        TeacherAccount a = am.register(req);
        check("registration returns account", a != null);
        check("password stored as hash (not plaintext)", !a.getPasswordHash().equals("secret1") && a.getSalt().length() == 32);
        check("email normalised", a.getEmail().equals("test@um.edu.my"));

        TeacherLogin dup = new TeacherLogin();
        dup.setFullName("Other"); dup.setEmail("test@um.edu.my"); dup.setPassword("abcdef");
        boolean threw = false;
        try { am.register(dup); } catch (InvalidResponseException e) { threw = true; }
        check("duplicate registration rejected with exception", threw);
        check("account count still 1", am.getAccountCount() == 1);
    }

    // 2. Login correct/incorrect
    static void testLogin() throws Exception {
        AccountManager am = new AccountManager();
        TeacherLogin req = new TeacherLogin();
        req.setFullName("Dr. Login"); req.setEmail("login@um.edu.my"); req.setPassword("correct1");
        am.register(req);

        TeacherLogin good = new TeacherLogin();
        good.setEmail("login@um.edu.my"); good.setPassword("correct1");
        check("login with correct credentials succeeds", am.login(good) != null);

        TeacherLogin bad = new TeacherLogin();
        bad.setEmail("login@um.edu.my"); bad.setPassword("wrong!!");
        check("login with wrong password fails", am.login(bad) == null);

        TeacherLogin unknown = new TeacherLogin();
        unknown.setEmail("nobody@um.edu.my"); unknown.setPassword("whatever");
        check("login with unknown email fails", am.login(unknown) == null);
    }

    // 3. Logout + tokens
    static void testLogoutAndTokens() throws Exception {
        AccountManager am = new AccountManager();
        TeacherLogin req = new TeacherLogin();
        req.setFullName("Dr. Token"); req.setEmail("token@um.edu.my"); req.setPassword("tokenpw");
        TeacherAccount a = am.register(req);
        String token = am.issueToken(a.getTeacherId());
        check("token resolves to teacher", a.getTeacherId().equals(am.resolveToken(token)));
        check("logout revokes token", am.revokeToken(token));
        check("revoked token no longer resolves", am.resolveToken(token) == null);
        check("revoke of unknown token returns false", !am.revokeToken("nope"));
    }

    // 4. Session creation + ownership
    static void testSessionCreationAndOwnership() throws Exception {
        AccountManager am = new AccountManager();
        SessionManager sm = new SessionManager();
        TeacherLogin r1 = new TeacherLogin();
        r1.setFullName("A"); r1.setEmail("a@um.edu.my"); r1.setPassword("aaaaaa");
        TeacherAccount t1 = am.register(r1);
        TeacherLogin r2 = new TeacherLogin();
        r2.setFullName("B"); r2.setEmail("b@um.edu.my"); r2.setPassword("bbbbbb");
        TeacherAccount t2 = am.register(r2);

        ClassroomSession s = sm.createSession(t1.getTeacherId(), "Week 1", "FOP", 1000L);
        check("session created with join code", s.getJoinCode() != null && s.getJoinCode().length() == 6);
        check("session owned by creator", s.getTeacherId().equals(t1.getTeacherId()));
        check("teacher lists own session", sm.listByTeacher(t1.getTeacherId()).length == 1);
        check("other teacher lists zero sessions", sm.listByTeacher(t2.getTeacherId()).length == 0);

        boolean ownershipEnforced = false;
        try { sm.requireOwnership(s.getSessionId(), t2.getTeacherId()); }
        catch (InvalidSessionException e) { ownershipEnforced = true; }
        check("ownership check blocks other teacher", ownershipEnforced);
        check("ownership check passes owner",
              sm.requireOwnership(s.getSessionId(), t1.getTeacherId()) == s);

        // join-code resolution + closed-session rejection
        check("join code resolves for active session",
              sm.findByJoinCode(s.getJoinCode()) == s);
        sm.endSession(s.getSessionId(), t1.getTeacherId(), null);
        boolean closedRejected = false;
        try { sm.findByJoinCode(s.getJoinCode()); }
        catch (SessionClosedException e) { closedRejected = true; }
        check("closed session rejected at join", closedRejected);

        boolean unknownRejected = false;
        try { sm.findById("ses-nope"); } catch (InvalidSessionException e) { unknownRejected = true; }
        check("unknown session id rejected", unknownRejected);
    }

    // 5. Question creation + one-active-question rule
    static void testQuestionCreationAndSingleActiveRule() throws Exception {
        SessionManager sm = new SessionManager();
        QuestionManager qm = new QuestionManager();
        ClassroomSession s = sm.createSession("tch-0001", "S", "", 1L);

        String[] options = {"alpha", "beta", "gamma", "delta"};
        Question mcq = qm.createQuestion(s.getSessionId(), "mcq", "Pick one", options, "B", null);
        check("mcq created", mcq instanceof MultipleChoiceQuestion);
        Question sq = qm.createQuestion(s.getSessionId(), "short", "Explain", null, "the counter tracks elements", "mentions tracking");
        check("short question created", sq instanceof ShortAnswerQuestion);

        qm.launchQuestion(mcq.getQuestionId());
        check("launch activates question", qm.findActiveBySession(s.getSessionId()) == mcq);
        // launching the second must end the first (one active per session)
        qm.launchQuestion(sq.getQuestionId());
        check("only one active question per session",
              qm.findActiveBySession(s.getSessionId()) == sq && "ended".equals(mcq.getStatus()));

        boolean badType = false;
        try { qm.createQuestion(s.getSessionId(), "essay", "x", null, null, null); }
        catch (InvalidQuestionException e) { badType = true; }
        check("unknown question type rejected", badType);

        boolean noSession = false;
        try { qm.createQuestion("", "mcq", "x", options, "A", null); }
        catch (InvalidSessionException e) { noSession = true; }
        check("question without session rejected", noSession);
    }

    // 6. Inheritance + polymorphism via Question references
    static void testInheritanceAndPolymorphism() throws Exception {
        QuestionManager qm = new QuestionManager();
        ResponseManager rm = new ResponseManager();
        String[] options = {"int[] a = new int[10];", "int a;", "array a;", "none"};
        Question mcq = qm.createQuestion("ses-x", "mcq", "Declaration?", options, "A", null);
        Question sq = qm.createQuestion("ses-x", "short", "What is a counter?", null,
                "counter tracks the number of elements stored", null);

        // One method, two Question references, two different behaviours:
        check("MCQ evaluateAnswer correct (via Question ref)",
              mcq.evaluateAnswer("a").equals(Question.RESULT_CORRECT));
        check("MCQ evaluateAnswer incorrect",
              mcq.evaluateAnswer("C").equals(Question.RESULT_INCORRECT));
        check("MCQ invalid letter is incorrect",
              mcq.evaluateAnswer("Z").equals(Question.RESULT_INCORRECT));
        check("short evaluateAnswer matches keywords (via Question ref)",
              sq.evaluateAnswer("it tracks the number of elements").equals(Question.RESULT_CORRECT));
        check("short evaluateAnswer partial",
              sq.evaluateAnswer("counter goes up").equals(Question.RESULT_PARTIAL)
              || sq.evaluateAnswer("counter goes up").equals(Question.RESULT_CORRECT));
        check("short evaluateAnswer empty is incorrect",
              sq.evaluateAnswer("").equals(Question.RESULT_INCORRECT));

        // Polymorphic dispatch through a Question[] array:
        Question[] mixed = {mcq, sq};
        int mcqEvals = 0, shortEvals = 0;
        for (Question q : mixed) {
            String result = q.evaluateAnswer("A");
            if (q instanceof MultipleChoiceQuestion && Question.RESULT_CORRECT.equals(result)) mcqEvals++;
            if (q instanceof ShortAnswerQuestion) shortEvals++; // keyword 'a' in key? no — exercises short path
        }
        check("polymorphic dispatch through Question[] array", mcqEvals == 1 && shortEvals == 1);
        boolean beforeLaunch = !mcq.acceptsSubmissions();
        qm.launchQuestion(mcq.getQuestionId());
        check("acceptsSubmissions respects status", beforeLaunch && mcq.acceptsSubmissions());

        // Response evaluation records the polymorphic result
        ClassroomSession dummy = null;
        qm.launchQuestion(mcq.getQuestionId());
        StudentResponse r = rm.submit(mcq, "ses-x", "active", "p-aaa", "A", "Very confident", 5L);
        check("response stores polymorphic evaluation", Question.RESULT_CORRECT.equals(r.getPreliminaryResult()));
    }

    // 7. Student join + response business rules
    static void testStudentJoinAndBusinessRules() throws Exception {
        SessionManager sm = new SessionManager();
        ParticipantManager pm = new ParticipantManager();
        QuestionManager qm = new QuestionManager();
        ResponseManager rm = new ResponseManager();
        ClassroomSession s = sm.createSession("tch-0001", "S", "", 1L);

        // closed session cannot accept participants
        Participant joined = pm.join(s, "browser-token-1", 10L);
        check("participant joins with anonymous id", joined.getParticipantId().startsWith("p-"));
        check("same token re-join is idempotent",
              pm.join(s, "browser-token-1", 11L) == joined);
        sm.endSession(s.getSessionId(), "tch-0001", null);
        boolean closedJoin = false;
        try { pm.join(s, "browser-token-2", 12L); } catch (SessionClosedException e) { closedJoin = true; }
        check("closed session rejects new participant", closedJoin);

        // ended question rejects submission, duplicate rejected, confidence required
        ClassroomSession s2 = sm.createSession("tch-0001", "S2", "", 2L);
        String[] options = {"w", "x", "y", "z"};
        Question q = qm.createQuestion(s2.getSessionId(), "mcq", "Q?", options, "A", null);
        boolean beforeLaunch = false;
        try { rm.submit(q, s2.getSessionId(), "active", "p-1", "A", "Very confident", 1L); }
        catch (SessionClosedException e) { beforeLaunch = true; }
        check("pending question rejects submissions", beforeLaunch);

        qm.launchQuestion(q.getQuestionId());
        rm.submit(q, s2.getSessionId(), "active", "p-1", "A", "Very confident", 2L);
        boolean duplicate = false;
        try { rm.submit(q, s2.getSessionId(), "active", "p-1", "B", "Very confident", 3L); }
        catch (DuplicateResponseException e) { duplicate = true; }
        check("duplicate submission rejected", duplicate);

        boolean noConfidence = false;
        try { rm.submit(q, s2.getSessionId(), "active", "p-2", "B", "Kind of sure", 4L); }
        catch (InvalidResponseException e) { noConfidence = true; }
        check("invalid confidence rejected", noConfidence);

        boolean emptyAnswer = false;
        try { rm.submit(q, s2.getSessionId(), "active", "p-2", "  ", "Not sure", 5L); }
        catch (InvalidResponseException e) { emptyAnswer = true; }
        check("empty answer rejected", emptyAnswer);

        boolean wrongSession = false;
        try { rm.submit(q, "ses-other", "active", "p-3", "B", "Not sure", 6L); }
        catch (InvalidQuestionException e) { wrongSession = true; }
        check("question/session mismatch rejected", wrongSession);

        qm.endQuestion(q.getQuestionId());
        boolean ended = false;
        try { rm.submit(q, s2.getSessionId(), "active", "p-9", "B", "Not sure", 7L); }
        catch (SessionClosedException e) { ended = true; }
        check("ended question rejects submissions", ended);

        // ended session rejects submissions even while its question is active again
        qm.launchQuestion(q.getQuestionId());
        boolean endedSession = false;
        try { rm.submit(q, s2.getSessionId(), "ended", "p-9", "B", "Not sure", 8L); }
        catch (SessionClosedException e) { endedSession = true; }
        check("ended session rejects submissions", endedSession);
    }

    // 8. Array capacity checks
    static void testArrayCapacity() throws Exception {
        SessionManager sm = new SessionManager();
        for (int i = 0; i < SessionManager.MAX_SESSIONS; i++) {
            sm.createSession("tch-0001", "filler-" + i, "", 1L);
        }
        check("session array fills to capacity", sm.getSessionCount() == SessionManager.MAX_SESSIONS);
        boolean full = false;
        try { sm.createSession("tch-0001", "overflow", "", 1L); }
        catch (InvalidSessionException e) { full = true; }
        check("session capacity overflow rejected", full);
    }

    // 9. ResponseNotFoundException
    static void testResponseNotFoundException() throws Exception {
        ResponseManager rm = new ResponseManager();
        boolean thrown = false;
        try { rm.findById("rsp-999999"); } catch (ResponseNotFoundException e) { thrown = true; }
        check("unknown response id throws ResponseNotFoundException", thrown);
    }

    // 10. Analytics
    static void testAnalytics() throws Exception {
        QuestionManager qm = new QuestionManager();
        ResponseManager rm = new ResponseManager();
        ParticipantManager pm = new ParticipantManager();
        String[] options = {"w", "x", "y", "z"};
        Question q = qm.createQuestion("ses-a", "mcq", "Q?", options, "A", null);
        qm.launchQuestion(q.getQuestionId());
        rm.submit(q, "ses-a", "active", "p-1", "A", "Very confident", 1L);
        rm.submit(q, "ses-a", "active", "p-2", "C", "Just guessing", 2L);
        rm.submit(q, "ses-a", "active", "p-3", "A", "Somewhat confident", 3L);

        int[] answers = AnalyticsManager.computeAnswerDistribution(q, rm.listByQuestion(q.getQuestionId()));
        check("answer distribution correct", answers[0] == 2 && answers[1] == 0 && answers[2] == 1 && answers[3] == 0);
        int[] conf = AnalyticsManager.computeConfidenceDistribution(rm.listByQuestion(q.getQuestionId()));
        check("confidence distribution correct",
              conf[0] == 1 && conf[1] == 1 && conf[2] == 1 && conf[3] == 0);
        AnalyticsManager.Stats stats = AnalyticsManager.computeStats("ses-a", rm.countByQuestion(q.getQuestionId()), pm);
        check("stats computed", stats.participantsJoined == 0 && stats.responsesSubmitted == 3);
    }
}
