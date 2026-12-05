package server;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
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
import model.StudentResponse;
import model.TeacherAccount;
import model.TeacherLogin;
import service.FileManager;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * ClassPulse REST API (Java built-in HttpServer + Gson).
 *
 * Endpoints (final, Part 4):
 *   POST /api/accounts/register        {fullName,email,password} -> {token,teacher}
 *   POST /api/accounts/login           {email,password}          -> {token,teacher}
 *   POST /api/accounts/logout          Bearer token              -> {ok}
 *   POST /api/sessions                 Bearer {title,course}     -> {session}
 *   GET  /api/sessions                 Bearer                    -> {sessions:[...]}
 *   GET  /api/sessions/{id}            Bearer                    -> {session}
 *   POST /api/sessions/{id}/end        Bearer                    -> {session}
 *   POST /api/sessions/{code}/join     {participationToken}      -> {participantId, sessionId}
 *   GET  /api/sessions/{id}/questions  Bearer                    -> {questions:[...]} (no answer keys)
 *   POST /api/questions                Bearer {sessionId,type,text,options,answerKey,answerKeyNote,rubric,launch}
 *   GET  /api/sessions/{id}/questions/active  (no auth; student) -> {question} | {question:null}
 *   POST /api/questions/{id}/launch    Bearer                    -> {question}
 *   POST /api/questions/{id}/end       Bearer                    -> {question}
 *   POST /api/responses                {sessionId,participantId,questionId,answer,confidence} -> {response}
 *   GET  /api/sessions/{id}/analytics  Bearer                    -> analytics payload
 *   GET  /api/health                                             -> counters
 *
 * Status codes: 200 ok, 400 invalid input, 401 unauthenticated/anonymous,
 * 403 wrong owner, 404 missing resource, 405 wrong method, 409 duplicate
 * response / conflict (e.g. joining a closed session), 500 unexpected.
 */
public class ClassPulseApiServer {
    public static final int PORT = 8080;

    private final AccountManager accountManager = new AccountManager();
    private final SessionManager sessionManager = new SessionManager();
    private final ParticipantManager participantManager = new ParticipantManager();
    private final QuestionManager questionManager = new QuestionManager();
    private final ResponseManager responseManager = new ResponseManager();
    private final service.AIAnalysisService aiService = new service.AIAnalysisService();

    // serializeNulls(): without it Gson OMITS map entries whose value is null,
    // so {"question": null} would vanish from responses and the frontend could
    // not distinguish "no question" from "not loaded yet".
    private final Gson gson = new GsonBuilder().serializeNulls().create();

    private final FileManager fileManager =
            new FileManager(System.getenv().getOrDefault("CLASSPULSE_DATA_DIR", "data"));

    public static void main(String[] args) throws IOException {
        int port = PORT;
        if (args.length > 0) {
            try { port = Integer.parseInt(args[0]); } catch (NumberFormatException ignored) {}
        }
        new ClassPulseApiServer().start(port);
    }

    public void start(int port) throws IOException {
        loadFromDisk();
        HttpServer server = HttpServer.create(new InetSocketAddress("0.0.0.0", port), 0);
        server.createContext("/api", this::route);
        server.setExecutor(java.util.concurrent.Executors.newFixedThreadPool(8));
        server.start();
        System.out.println("ClassPulse backend listening on http://0.0.0.0:" + port);
    }

    private void loadFromDisk() {
        try {
            fileManager.ensureFiles();
            fileManager.loadAccounts(accountManager);
            fileManager.loadSessions(sessionManager);
            fileManager.loadParticipants(participantManager, sessionManager);
            fileManager.loadQuestions(questionManager, sessionManager);
            fileManager.loadResponses(responseManager, questionManager, sessionManager);
            for (String warning : fileManager.getLoadWarnings()) {
                System.out.println("[FileManager] " + warning);
            }
            System.out.println("[FileManager] loaded " + accountManager.getAccountCount() + " accounts, "
                    + sessionManager.getSessionCount() + " sessions, "
                    + participantManager.getParticipantCount() + " participants, "
                    + questionManager.getQuestionCount() + " questions, "
                    + responseManager.getResponseCount() + " responses");
        } catch (IOException e) {
            System.err.println("[FileManager] FATAL: could not read data directory: " + e.getMessage());
        }
    }

    /** Best-effort synchronous save of every store after a mutating request.
     *  Each saveX takes its own manager lock and snapshots the array under it,
     *  so concurrent mutations never race on the shared temp files; the whole
     *  persistAll is guarded so the five writes never interleave either. */
    private synchronized void persistAll() {
        try {
            fileManager.saveAccounts(accountManager);
            fileManager.saveSessions(sessionManager);
            fileManager.saveParticipants(participantManager);
            fileManager.saveQuestions(questionManager);
            fileManager.saveResponses(responseManager);
        } catch (IOException e) {
            System.err.println("[FileManager] save failed: " + e.getMessage());
        }
    }

    // ---------------- routing ----------------

    private void route(HttpExchange exchange) {
        try {
            String method = exchange.getRequestMethod();
            String path = exchange.getRequestURI().getPath();

            // CORS: the Vite dev origin calls this API cross-origin.
            exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
            exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
            exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type, Authorization");
            if ("OPTIONS".equals(method)) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }

            String[] seg = path.split("/");
            // seg[0]="" seg[1]="api" seg[2]=resource...

            if ("GET".equals(method) && "/api/health".equals(path)) { handleHealth(exchange); return; }

            if (seg.length >= 3 && "accounts".equals(seg[2])) {
                String action = seg.length > 3 ? seg[3] : "";
                if ("POST".equals(method) && "register".equals(action)) { handleRegister(exchange); return; }
                if ("POST".equals(method) && "login".equals(action)) { handleLogin(exchange); return; }
                if ("POST".equals(method) && "logout".equals(action)) { handleLogout(exchange); return; }
            }

            if (seg.length >= 3 && "sessions".equals(seg[2])) {
                String idOrCode = seg.length > 3 ? seg[3] : null;
                String tail = seg.length > 4 ? seg[4] : null;
                String tail2 = seg.length > 5 ? seg[5] : null;

                if (idOrCode == null) {
                    if ("POST".equals(method)) { handleCreateSession(exchange); return; }
                    if ("GET".equals(method)) { handleListSessions(exchange); return; }
                } else if (tail == null) {
                    if ("GET".equals(method)) { handleGetSession(exchange, idOrCode); return; }
                } else if ("end".equals(tail) && "POST".equals(method)) {
                    handleEndSession(exchange, idOrCode); return;
                } else if ("join".equals(tail) && "POST".equals(method)) {
                    handleJoin(exchange, idOrCode); return;
                } else if ("questions".equals(tail)) {
                    if (tail2 == null && "GET".equals(method)) { handleListQuestions(exchange, idOrCode); return; }
                    if ("active".equals(tail2) && "GET".equals(method)) { handleActiveQuestion(exchange, idOrCode); return; }
                } else if ("analytics".equals(tail) && "GET".equals(method)) {
                    handleAnalytics(exchange, idOrCode); return;
                }
            }

            if (seg.length >= 3 && "questions".equals(seg[2])) {
                String id = seg.length > 3 ? seg[3] : null;
                String action = seg.length > 4 ? seg[4] : null;
                if (id == null && "POST".equals(method)) { handleCreateQuestion(exchange); return; }
                if (id != null && "launch".equals(action) && "POST".equals(method)) { handleLaunchQuestion(exchange, id); return; }
                if (id != null && "end".equals(action) && "POST".equals(method)) { handleEndQuestion(exchange, id); return; }
                if (id != null && "analytics".equals(action) && "GET".equals(method)) { handleQuestionAnalytics(exchange, id); return; }
                if (id != null && "responses".equals(action) && "GET".equals(method)) { handleQuestionResponses(exchange, id); return; }
                if (id != null && "ai-analysis".equals(action) && "POST".equals(method)) { handleAiAnalysis(exchange, id); return; }
            }

            if (seg.length >= 3 && "responses".equals(seg[2]) && "POST".equals(method)) { handleSubmitResponse(exchange); return; }
            if (seg.length >= 4 && "responses".equals(seg[2]) && "GET".equals(method)) { handleGetResponse(exchange, seg[3]); return; }

            sendError(exchange, 404, "Endpoint not found.");
        } catch (Exception e) {
            System.err.println("[API] unexpected error on " + exchange.getRequestURI() + ": " + e);
            try {
                sendError(exchange, 500, "Unexpected server error.");
            } catch (IOException ignored) {}
        }
    }

    // ---------------- auth ----------------

    private void handleRegister(HttpExchange exchange) throws IOException {
        TeacherLogin login = safeParse(body(exchange), TeacherLogin.class);
        if (login == null) { sendError(exchange, 400, "Request body must be JSON with fullName, email and password."); return; }
        try {
            TeacherAccount account = accountManager.register(login);
            String token = accountManager.issueToken(account.getTeacherId());
            persistAll();
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("token", token);
            data.put("teacher", teacherView(account));
            sendOk(exchange, data);
        } catch (exceptions.InvalidResponseException e) {
            sendError(exchange, 400, e.getMessage());
        }
    }

    private void handleLogin(HttpExchange exchange) throws IOException {
        TeacherLogin login = safeParse(body(exchange), TeacherLogin.class);
        if (login == null) { sendError(exchange, 400, "Request body must be JSON with email and password."); return; }
        TeacherAccount account = accountManager.login(login);
        if (account == null) {
            sendError(exchange, 401, "Invalid email or password.");
            return;
        }
        String token = accountManager.issueToken(account.getTeacherId());
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("token", token);
        data.put("teacher", teacherView(account));
        sendOk(exchange, data);
    }

    private void handleLogout(HttpExchange exchange) throws IOException {
        String token = bearerToken(exchange);
        boolean revoked = token != null && accountManager.revokeToken(token);
        if (!revoked) {
            sendError(exchange, 401, "Invalid or expired token.");
            return;
        }
        sendOk(exchange, null);
    }

    // ---------------- sessions (teacher) ----------------

    private void handleCreateSession(HttpExchange exchange) throws IOException {
        String teacherId = authenticate(exchange);
        if (teacherId == null) { sendError(exchange, 401, "Authentication required."); return; }
        Map<String, Object> payload = safeParseMap(body(exchange));
        if (payload == null) { sendError(exchange, 400, "Request body must be JSON with a session title."); return; }
        try {
            ClassroomSession session = sessionManager.createSession(
                    teacherId, text(payload, "title"), text(payload, "course"), System.currentTimeMillis());
            persistAll();
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("session", sessionView(session, 0, 0, 0));
            sendOk(exchange, data);
        } catch (exceptions.InvalidSessionException e) {
            sendError(exchange, 400, e.getMessage());
        }
    }

    private void handleListSessions(HttpExchange exchange) throws IOException {
        String teacherId = authenticate(exchange);
        if (teacherId == null) { sendError(exchange, 401, "Authentication required."); return; }
        ClassroomSession[] list = sessionManager.listByTeacher(teacherId);
        List<Map<String, Object>> sessions = new ArrayList<>();
        for (ClassroomSession s : list) {
            sessions.add(sessionView(s,
                    participantManager.countBySession(s.getSessionId()),
                    questionManager.listBySession(s.getSessionId()).length,
                    responseManager.countBySession(s.getSessionId())));
        }
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("sessions", sessions);
        sendOk(exchange, data);
    }

    /** Gets one session by internal id (teacher-owned) or join code (student lookup). */
    private void handleGetSession(HttpExchange exchange, String idOrCode) throws IOException {
        try {
            ClassroomSession byCode = tryFindByJoinCode(idOrCode);
            if (byCode != null) {
                // Public, minimal view for code lookup (students pre-join).
                Map<String, Object> data = new LinkedHashMap<>();
                data.put("session", publicSessionView(byCode));
                sendOk(exchange, data);
                return;
            }
            // A 6-char code-shaped segment that matches nothing is a bad join
            // code, not an auth problem — say so even to anonymous callers.
            if (isJoinCodeShape(idOrCode)) {
                sendError(exchange, 404, "No open session with join code '" + idOrCode + "'.");
                return;
            }
            String teacherId = authenticate(exchange);
            if (teacherId == null) { sendError(exchange, 401, "Authentication required."); return; }
            ClassroomSession session = sessionManager.requireOwnership(idOrCode, teacherId);
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("session", sessionView(session,
                    participantManager.countBySession(session.getSessionId()),
                    questionManager.listBySession(session.getSessionId()).length,
                    responseManager.countBySession(session.getSessionId())));
            sendOk(exchange, data);
        } catch (exceptions.InvalidSessionException e) {
            sendError(exchange, ownershipOrNotFound(e), e.getMessage());
        }
    }

    /** True when the segment looks like a student join code (6 chars, code alphabet). */
    private boolean isJoinCodeShape(String value) {
        if (value == null || value.length() != 6) return false;
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            boolean ok = (c >= 'A' && c <= 'Z') || (c >= '2' && c <= '9');
            if (!ok) return false;
        }
        return true;
    }

    private void handleEndSession(HttpExchange exchange, String sessionId) throws IOException {
        String teacherId = authenticate(exchange);
        if (teacherId == null) { sendError(exchange, 401, "Authentication required."); return; }
        try {
            sessionManager.endSession(sessionId, teacherId, questionManager);
            ClassroomSession session = sessionManager.findById(sessionId);
            persistAll();
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("session", sessionView(session,
                    participantManager.countBySession(sessionId),
                    questionManager.listBySession(sessionId).length,
                    responseManager.countBySession(sessionId)));
            sendOk(exchange, data);
        } catch (exceptions.InvalidSessionException e) {
            sendError(exchange, ownershipOrNotFound(e), e.getMessage());
        }
    }

    // ---------------- student join ----------------

    private void handleJoin(HttpExchange exchange, String joinCode) throws IOException {
        // The body must be a JSON object ({} is fine — token-less first join);
        // empty or malformed bodies are rejected so the anonymous endpoint
        // cannot mint participants from garbage requests.
        Map<String, Object> payload = safeParseMap(body(exchange));
        if (payload == null) {
            sendError(exchange, 400, "Request body must be a JSON object, e.g. {} or {\"participationToken\":\"...\"}.");
            return;
        }
        String participationToken = text(payload, "participationToken");
        if (participationToken != null && !participationToken.matches("[A-Za-z0-9\\-]{1,64}")) {
            sendError(exchange, 400, "Invalid participationToken format.");
            return;
        }
        try {
            ClassroomSession session = sessionManager.findByJoinCode(joinCode);
            Participant participant = participantManager.join(session, participationToken, System.currentTimeMillis());
            persistAll();
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("participantId", participant.getParticipantId());
            data.put("sessionId", session.getSessionId());
            sendOk(exchange, data);
        } catch (exceptions.InvalidSessionException e) {
            sendError(exchange, 404, e.getMessage());
        } catch (exceptions.SessionClosedException e) {
            sendError(exchange, 409, e.getMessage());
        }
    }

    // ---------------- questions ----------------

    private void handleCreateQuestion(HttpExchange exchange) throws IOException {
        String teacherId = authenticate(exchange);
        if (teacherId == null) { sendError(exchange, 401, "Authentication required."); return; }
        Map<String, Object> payload = safeParseMap(body(exchange));
        if (payload == null) { sendError(exchange, 400, "Request body must be JSON question data."); return; }
        String sessionId = text(payload, "sessionId");
        String type = text(payload, "type");
        String questionText = text(payload, "text");
        Object optionsObj = payload.get("options");
        String[] options = null;
        if (optionsObj instanceof List) {
            List<?> list = (List<?>) optionsObj;
            options = new String[list.size()];
            for (int i = 0; i < list.size(); i++) options[i] = String.valueOf(list.get(i));
        }
        String answerKey = text(payload, "answerKey");
        String answerKeyNote = text(payload, "answerKeyNote");
        String rubric = text(payload, "rubric");
        boolean launch = Boolean.TRUE.equals(payload.get("launch"));

        try {
            sessionManager.requireOwnership(sessionId, teacherId);
            // MCQ: answerKey must be the option letter; the teacher note goes into rubric.
            if ("mcq".equals(type)) {
                rubric = answerKeyNote;
            } else if (rubric == null || rubric.isBlank()) {
                rubric = answerKeyNote;
            }
            Question question = questionManager.createQuestion(sessionId, type, questionText, options, answerKey, rubric);
            if (launch) questionManager.launchQuestion(question.getQuestionId());
            persistAll();
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("question", teacherQuestionView(question));
            sendOk(exchange, data);
        } catch (exceptions.InvalidSessionException e) {
            sendError(exchange, ownershipOrNotFound(e), e.getMessage());
        } catch (exceptions.InvalidQuestionException e) {
            sendError(exchange, 400, e.getMessage());
        } catch (IllegalArgumentException e) {
            sendError(exchange, 400, e.getMessage());
        }
    }

    private void handleListQuestions(HttpExchange exchange, String sessionId) throws IOException {
        String teacherId = authenticate(exchange);
        if (teacherId == null) { sendError(exchange, 401, "Authentication required."); return; }
        try {
            sessionManager.requireOwnership(sessionId, teacherId);
            Question[] questions = questionManager.listBySession(sessionId);
            List<Map<String, Object>> list = new ArrayList<>();
            for (Question q : questions) {
                Map<String, Object> view = teacherQuestionView(q);
                view.put("responses", responseManager.countByQuestion(q.getQuestionId()));
                list.add(view);
            }
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("questions", list);
            sendOk(exchange, data);
        } catch (exceptions.InvalidSessionException e) {
            sendError(exchange, ownershipOrNotFound(e), e.getMessage());
        }
    }

    /** Active question for students: no auth, no answer key exposed. */
    private void handleActiveQuestion(HttpExchange exchange, String sessionId) throws IOException {
        try {
            ClassroomSession session = sessionManager.findById(sessionId); // 404 when unknown
            // An ended session never serves a live question, even if a stale
            // record (or pre-fix persisted file) still marks one active.
            Question question = "active".equals(session.getStatus())
                    ? questionManager.findActiveBySession(sessionId)
                    : null;
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("question", question == null ? null : studentQuestionView(question));
            data.put("sessionStatus", session.getStatus());
            sendOk(exchange, data);
        } catch (exceptions.InvalidSessionException e) {
            sendError(exchange, 404, e.getMessage());
        }
    }

    private void handleLaunchQuestion(HttpExchange exchange, String questionId) throws IOException {
        teacherQuestionAction(exchange, questionId, true);
    }

    private void handleEndQuestion(HttpExchange exchange, String questionId) throws IOException {
        teacherQuestionAction(exchange, questionId, false);
    }

    private void teacherQuestionAction(HttpExchange exchange, String questionId, boolean launch) throws IOException {
        String teacherId = authenticate(exchange);
        if (teacherId == null) { sendError(exchange, 401, "Authentication required."); return; }
        try {
            Question question = questionManager.findById(questionId);
            sessionManager.requireOwnership(question.getSessionId(), teacherId);
            // A question cannot go live (or be relaunched) once its session has ended.
            if (launch && !"active".equals(sessionManager.findById(question.getSessionId()).getStatus())) {
                sendError(exchange, 409, "This session has ended — its questions can no longer be launched.");
                return;
            }
            Question result = launch ? questionManager.launchQuestion(questionId) : questionManager.endQuestion(questionId);
            persistAll();
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("question", teacherQuestionView(result));
            sendOk(exchange, data);
        } catch (exceptions.InvalidQuestionException e) {
            sendError(exchange, 404, e.getMessage());
        } catch (exceptions.InvalidSessionException e) {
            sendError(exchange, ownershipOrNotFound(e), e.getMessage());
        }
    }

    // ---------------- responses (student) ----------------

    private void handleSubmitResponse(HttpExchange exchange) throws IOException {
        Map<String, Object> payload = safeParseMap(body(exchange));
        if (payload == null) { sendError(exchange, 400, "Request body must be JSON with sessionId, participantId, questionId, answer and confidence."); return; }
        String sessionId = text(payload, "sessionId");
        String participantId = text(payload, "participantId");
        String questionId = text(payload, "questionId");
        String answer = text(payload, "answer");
        String confidence = text(payload, "confidence");
        try {
            Participant participant = participantManager.findById(participantId);
            if (participant == null || !participant.getSessionId().equals(sessionId)) {
                sendError(exchange, 403, "Unknown participant for this session. Please re-join.");
                return;
            }
            Question question = questionManager.findById(questionId);
            String sessionStatus = sessionManager.findById(sessionId).getStatus();
            StudentResponse response = responseManager.submit(question, sessionId, sessionStatus,
                    participantId, answer, confidence, System.currentTimeMillis());
            persistAll();
            Map<String, Object> data = new LinkedHashMap<>();
            Map<String, Object> view = new LinkedHashMap<>();
            view.put("responseId", response.getResponseId());
            data.put("response", view);
            sendOk(exchange, data);
        } catch (exceptions.InvalidQuestionException e) {
            sendError(exchange, 404, e.getMessage());
        } catch (exceptions.InvalidSessionException e) {
            sendError(exchange, 404, e.getMessage());
        } catch (exceptions.InvalidResponseException e) {
            sendError(exchange, 400, e.getMessage());
        } catch (exceptions.DuplicateResponseException e) {
            sendError(exchange, 409, e.getMessage());
        } catch (exceptions.SessionClosedException e) {
            sendError(exchange, 409, e.getMessage());
        }
    }

    /**
     * Looks up a single response by id (owner-only, anonymised view).
     * Routes ResponseNotFoundException into a clean 404 instead of it being
     * test-only.
     */
    private void handleGetResponse(HttpExchange exchange, String responseId) throws IOException {
        String teacherId = authenticate(exchange);
        if (teacherId == null) { sendError(exchange, 401, "Authentication required."); return; }
        try {
            model.StudentResponse response = responseManager.findById(responseId);
            Question question = questionManager.findById(response.getQuestionId());
            sessionManager.requireOwnership(question.getSessionId(), teacherId);
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("responseId", response.getResponseId());
            data.put("questionId", response.getQuestionId());
            data.put("sessionId", response.getSessionId());
            data.put("answer", response.getAnswerText());
            data.put("confidence", response.getConfidence());
            data.put("submittedAt", response.getSubmittedAt());
            data.put("preliminaryResult", response.getPreliminaryResult());
            sendOk(exchange, data);
        } catch (exceptions.ResponseNotFoundException e) {
            sendError(exchange, 404, e.getMessage());
        } catch (exceptions.InvalidQuestionException e) {
            sendError(exchange, 404, e.getMessage());
        } catch (exceptions.InvalidSessionException e) {
            sendError(exchange, ownershipOrNotFound(e), e.getMessage());
        }
    }

    // ---------------- analytics (teacher) ----------------

    private void handleAnalytics(HttpExchange exchange, String sessionId) throws IOException {
        String teacherId = authenticate(exchange);
        if (teacherId == null) { sendError(exchange, 401, "Authentication required."); return; }
        try {
            sessionManager.requireOwnership(sessionId, teacherId);
            Question[] questions = questionManager.listBySession(sessionId);
            Question active = questionManager.findActiveBySession(sessionId);
            Question focus = active != null ? active : (questions.length > 0 ? questions[questions.length - 1] : null);

            int joined = participantManager.countBySession(sessionId);
            int responsesTotal = responseManager.countBySession(sessionId);
            // Participation rate = distinct participants who responded / joined
            // (a participant answering several questions counts once).
            int responders = countDistinctResponders(sessionId);

            int[] answerCounts = new int[MultipleChoiceQuestion.OPTION_COUNT];
            int[] confidenceCounts = new int[StudentResponse.VALID_CONFIDENCE_LEVELS.length];
            List<Map<String, Object>> shortAnswers = new ArrayList<>();
            if (focus != null) {
                StudentResponse[] responses = responseManager.listByQuestion(focus.getQuestionId());
                answerCounts = AnalyticsManager.computeAnswerDistribution(focus, responses);
                confidenceCounts = AnalyticsManager.computeConfidenceDistribution(responses);
                for (int i = 0; i < responses.length; i++) {
                    if ("short".equals(focus.getType())) {
                        Map<String, Object> a = new LinkedHashMap<>();
                        a.put("label", "Response " + (i + 1)); // anonymised — no participant IDs exposed
                        a.put("answer", responses[i].getAnswerText());
                        a.put("confidence", responses[i].getConfidence());
                        shortAnswers.add(a);
                    }
                }
            }

            int answerTotal = sum(answerCounts);
            List<Map<String, Object>> answerDistribution = new ArrayList<>();
            for (int i = 0; i < answerCounts.length; i++) {
                Map<String, Object> entry = new LinkedHashMap<>();
                entry.put("option", String.valueOf((char) ('A' + i)));
                entry.put("count", answerCounts[i]);
                entry.put("percent", percent(answerCounts[i], answerTotal));
                answerDistribution.add(entry);
            }
            int confidenceTotal = sum(confidenceCounts);
            List<Map<String, Object>> confidenceDistribution = new ArrayList<>();
            for (int i = 0; i < confidenceCounts.length; i++) {
                Map<String, Object> entry = new LinkedHashMap<>();
                entry.put("level", StudentResponse.VALID_CONFIDENCE_LEVELS[i]);
                entry.put("count", confidenceCounts[i]);
                entry.put("percent", percent(confidenceCounts[i], confidenceTotal));
                confidenceDistribution.add(entry);
            }

            Map<String, Object> data = new LinkedHashMap<>();
            data.put("participantsJoined", joined);
            data.put("responsesSubmitted", responsesTotal);
            data.put("responders", responders);
            data.put("participationRate", AnalyticsManager.participationRate(joined, responders));
            data.put("focusQuestionId", focus == null ? null : focus.getQuestionId());
            data.put("focusQuestionText", focus == null ? null : focus.getText());
            data.put("focusQuestionType", focus == null ? null : focus.getType());
            data.put("answerDistribution", answerDistribution);
            data.put("confidenceDistribution", confidenceDistribution);
            data.put("shortAnswers", shortAnswers);
            sendOk(exchange, data);
        } catch (exceptions.InvalidSessionException e) {
            sendError(exchange, ownershipOrNotFound(e), e.getMessage());
        }
    }

    /** Per-question analytics for the teacher (e.g. history pages). Owner-only. */
    private void handleQuestionAnalytics(HttpExchange exchange, String questionId) throws IOException {
        String teacherId = authenticate(exchange);
        if (teacherId == null) { sendError(exchange, 401, "Authentication required."); return; }
        try {
            Question question = questionManager.findById(questionId);
            sessionManager.requireOwnership(question.getSessionId(), teacherId);

            StudentResponse[] responses = responseManager.listByQuestion(questionId);
            int[] answerCounts = AnalyticsManager.computeAnswerDistribution(question, responses);
            int[] confidenceCounts = AnalyticsManager.computeConfidenceDistribution(responses);

            int answerTotal = sum(answerCounts);
            List<Map<String, Object>> answerDistribution = new ArrayList<>();
            for (int i = 0; i < answerCounts.length; i++) {
                Map<String, Object> entry = new LinkedHashMap<>();
                entry.put("option", String.valueOf((char) ('A' + i)));
                entry.put("count", answerCounts[i]);
                entry.put("percent", percent(answerCounts[i], answerTotal));
                answerDistribution.add(entry);
            }
            int confidenceTotal = sum(confidenceCounts);
            List<Map<String, Object>> confidenceDistribution = new ArrayList<>();
            for (int i = 0; i < confidenceCounts.length; i++) {
                Map<String, Object> entry = new LinkedHashMap<>();
                entry.put("level", StudentResponse.VALID_CONFIDENCE_LEVELS[i]);
                entry.put("count", confidenceCounts[i]);
                entry.put("percent", percent(confidenceCounts[i], confidenceTotal));
                confidenceDistribution.add(entry);
            }
            List<Map<String, Object>> shortAnswers = new ArrayList<>();
            for (int i = 0; i < responses.length; i++) {
                if ("short".equals(question.getType())) {
                    Map<String, Object> a = new LinkedHashMap<>();
                    a.put("label", "Response " + (i + 1)); // anonymised — no participant IDs exposed
                    a.put("answer", responses[i].getAnswerText());
                    a.put("confidence", responses[i].getConfidence());
                    shortAnswers.add(a);
                }
            }

            Map<String, Object> data = new LinkedHashMap<>();
            data.put("questionId", question.getQuestionId());
            data.put("questionText", question.getText());
            data.put("questionType", question.getType());
            data.put("questionStatus", question.getStatus());
            data.put("responsesSubmitted", responses.length);
            data.put("answerDistribution", answerDistribution);
            data.put("confidenceDistribution", confidenceDistribution);
            data.put("shortAnswers", shortAnswers);
            sendOk(exchange, data);
        } catch (exceptions.InvalidQuestionException e) {
            sendError(exchange, 404, e.getMessage());
        } catch (exceptions.InvalidSessionException e) {
            sendError(exchange, ownershipOrNotFound(e), e.getMessage());
        }
    }

    /**
     * Runs AI analysis for one ended question (owner-only). All failure modes
     * (disabled AI, provider errors, malformed output) return JSON errors with
     * 4xx/5xx codes and never touch stored classroom data.
     */
    private void handleAiAnalysis(HttpExchange exchange, String questionId) throws IOException {
        String teacherId = authenticate(exchange);
        if (teacherId == null) { sendError(exchange, 401, "Authentication required."); return; }
        try {
            Question question = questionManager.findById(questionId);
            sessionManager.requireOwnership(question.getSessionId(), teacherId);
            StudentResponse[] responses = responseManager.listByQuestion(questionId);
            try {
                service.AIAnalysisResult result = aiService.analyse(question, responses);
                Map<String, Object> data = new LinkedHashMap<>();
                data.put("isMock", result.isMock());
                data.put("source", result.getSource());
                data.put("summary", result.getSummary());
                data.put("misconceptions", result.getMisconceptions());
                data.put("recommendations", result.getRecommendations());
                data.put("followUpQuestion", result.getFollowUpQuestion());
                sendOk(exchange, data);
            } catch (service.AIAnalysisService.AIServiceException e) {
                // 503 = AI side unavailable; classroom data unaffected.
                sendError(exchange, 503, e.getMessage());
            }
        } catch (exceptions.InvalidQuestionException e) {
            sendError(exchange, 404, e.getMessage());
        } catch (exceptions.InvalidSessionException e) {
            sendError(exchange, ownershipOrNotFound(e), e.getMessage());
        }
    }

    /** Anonymised response list for one question. Owner-only. */
    private void handleQuestionResponses(HttpExchange exchange, String questionId) throws IOException {        String teacherId = authenticate(exchange);
        if (teacherId == null) { sendError(exchange, 401, "Authentication required."); return; }
        try {
            Question question = questionManager.findById(questionId);
            sessionManager.requireOwnership(question.getSessionId(), teacherId);
            StudentResponse[] responses = responseManager.listByQuestion(questionId);
            List<Map<String, Object>> list = new ArrayList<>();
            for (int i = 0; i < responses.length; i++) {
                Map<String, Object> view = new LinkedHashMap<>();
                view.put("label", "Response " + (i + 1)); // anonymised — no participant IDs exposed
                view.put("answer", responses[i].getAnswerText());
                view.put("confidence", responses[i].getConfidence());
                view.put("preliminaryResult", responses[i].getPreliminaryResult());
                list.add(view);
            }
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("responses", list);
            sendOk(exchange, data);
        } catch (exceptions.InvalidQuestionException e) {
            sendError(exchange, 404, e.getMessage());
        } catch (exceptions.InvalidSessionException e) {
            sendError(exchange, ownershipOrNotFound(e), e.getMessage());
        }
    }

    private void handleHealth(HttpExchange exchange) throws IOException {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("status", "ok");
        data.put("accounts", accountManager.getAccountCount());
        data.put("sessions", sessionManager.getSessionCount());
        data.put("questions", questionManager.getQuestionCount());
        data.put("responses", responseManager.getResponseCount());
        data.put("participants", participantManager.getParticipantCount());
        sendOk(exchange, data);
    }

    // ---------------- helpers ----------------

    /** 404 for unknown resources, 403 when the session exists but is not yours. */
    private int ownershipOrNotFound(exceptions.InvalidSessionException e) {
        return e.getMessage() != null && e.getMessage().contains("do not have access") ? 403 : 404;
    }

    /** Counts distinct participants with at least one response in the session (plain arrays). */
    private int countDistinctResponders(String sessionId) {
        StudentResponse[] responses = responseManager.getAll();
        String[] seen = new String[responses.length];
        int seenCount = 0;
        for (int i = 0; i < responses.length; i++) {
            if (!responses[i].getSessionId().equals(sessionId)) continue;
            boolean duplicate = false;
            for (int j = 0; j < seenCount; j++) {
                if (seen[j].equals(responses[i].getParticipantId())) { duplicate = true; break; }
            }
            if (!duplicate) seen[seenCount++] = responses[i].getParticipantId();
        }
        return seenCount;
    }

    private int sum(int[] values) {
        int total = 0;
        for (int value : values) total += value;
        return total;
    }

    /** Percentage rounded to the nearest whole number; 0 when total is 0. */
    private int percent(int part, int total) {
        if (total == 0) return 0;
        return Math.round((float) part * 100 / total);
    }

    private ClassroomSession tryFindByJoinCode(String idOrCode) {
        // Join codes are exactly 6 chars [A-Z2-9]; internal ids start with "ses-".
        if (idOrCode == null || idOrCode.length() != 6) return null;
        try {
            return sessionManager.findByJoinCode(idOrCode);
        } catch (Exception e) {
            return null;
        }
    }

    private String authenticate(HttpExchange exchange) {
        return accountManager.resolveToken(bearerToken(exchange));
    }

    private String bearerToken(HttpExchange exchange) {
        String header = exchange.getRequestHeaders().getFirst("Authorization");
        if (header != null && header.startsWith("Bearer ")) return header.substring(7);
        return null;
    }

    private Map<String, Object> teacherView(TeacherAccount account) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", account.getTeacherId());
        view.put("fullName", account.getFullName());
        view.put("email", account.getEmail());
        return view;
    }

    private Map<String, Object> publicSessionView(ClassroomSession s) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("joinCode", s.getJoinCode());
        map.put("status", s.getStatus());
        return map;
    }

    private Map<String, Object> sessionView(ClassroomSession s, int participants, int questions, int responses) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", s.getSessionId());
        map.put("joinCode", s.getJoinCode());
        map.put("title", s.getTitle());
        map.put("course", s.getCourse());
        map.put("createdAt", s.getCreatedAt());
        map.put("status", s.getStatus());
        map.put("participantCount", participants);
        map.put("questionCount", questions);
        map.put("responseCount", responses);
        return map;
    }

    /** Teacher view: includes the answer key; never sent to students. */
    private Map<String, Object> teacherQuestionView(Question q) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", q.getQuestionId());
        map.put("sessionId", q.getSessionId());
        map.put("type", q.getType());
        map.put("text", q.getText());
        map.put("status", q.getStatus());
        map.put("answerKey", q.getAnswerKey());
        map.put("rubric", q.getRubric());
        if (q instanceof MultipleChoiceQuestion) {
            map.put("options", ((MultipleChoiceQuestion) q).getOptions());
        }
        return map;
    }

    /** Student view: question content only — no answer key, no rubric. */
    private Map<String, Object> studentQuestionView(Question q) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", q.getQuestionId());
        map.put("sessionId", q.getSessionId());
        map.put("type", q.getType());
        map.put("text", q.getText());
        map.put("status", q.getStatus());
        if (q instanceof MultipleChoiceQuestion) {
            map.put("options", ((MultipleChoiceQuestion) q).getOptions());
        }
        return map;
    }

    /**
     * Parses a JSON body into the given type. Returns null when the body is
     * empty, malformed, or not a JSON object — callers respond 400 in that
     * case instead of leaking a 500 (H3).
     */
    private <T> T safeParse(String body, Class<T> type) {
        if (body == null || body.isBlank()) return null;
        try {
            return gson.fromJson(body, type);
        } catch (Exception e) {
            return null;
        }
    }

    /** Parses a JSON object body; null when empty/malformed (see safeParse). */
    @SuppressWarnings("unchecked")
    private <V> Map<String, V> safeParseMap(String body) {
        return safeParse(body, Map.class);
    }

    private String str(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    /**
     * Type-safe field reader: returns the value only when it is a JSON
     * string (Gson parses numbers as Double, booleans as Boolean — reading
     * those through Map<String,String> would throw ClassCastException and
     * surface as a 500). Non-string values return null so existing
     * validation rejects them with a clean 400.
     */
    private String text(Map<String, ?> payload, String field) {
        Object value = payload.get(field);
        return value instanceof String ? (String) value : null;
    }

    private String body(HttpExchange exchange) throws IOException {
        return new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
    }

    private void sendOk(HttpExchange exchange, Map<String, Object> data) throws IOException {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("ok", true);
        if (data != null) res.putAll(data);
        sendJson(exchange, 200, res);
    }

    private void sendError(HttpExchange exchange, int status, String message) throws IOException {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("ok", false);
        res.put("error", message);
        sendJson(exchange, status, res);
    }

    private void sendJson(HttpExchange exchange, int status, Map<String, Object> payload) throws IOException {
        byte[] bytes = gson.toJson(payload).getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json");
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream out = exchange.getResponseBody()) {
            out.write(bytes);
        }
    }
}
