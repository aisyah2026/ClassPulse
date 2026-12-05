package server;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import manager.AccountManager;
import manager.ParticipantManager;
import manager.QuestionManager;
import manager.ResponseManager;
import manager.SessionManager;
import manager.AnalyticsManager;
import model.ClassroomSession;
import model.Participant;
import model.Question;
import model.TeacherAccount;
import model.TeacherLogin;
import exceptions.InvalidSessionException;
import service.FileManager;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * ClassPulse REST server. Java built-in HttpServer + Gson.
 * Part 2 provides the foundation wiring; full frontend/backend integration
 * is Part 4. Persistence (text files) is Part 3.
 */
public class ClassPulseServer {
    public static final int PORT = 8080;

    private final AccountManager accountManager = new AccountManager();
    private final SessionManager sessionManager = new SessionManager();
    private final ParticipantManager participantManager = new ParticipantManager();
    private final QuestionManager questionManager = new QuestionManager();
    private final ResponseManager responseManager = new ResponseManager();

    private final Gson gson = new GsonBuilder().create();

    // Text-file persistence (Part 3). Data directory overridable via env var
    // CLASSPULSE_DATA_DIR; defaults to backend/data next to the project root.
    private final FileManager fileManager =
            new FileManager(System.getenv().getOrDefault("CLASSPULSE_DATA_DIR", "data"));

    public static void main(String[] args) throws IOException {
        int port = PORT;
        if (args.length > 0) {
            try { port = Integer.parseInt(args[0]); } catch (NumberFormatException ignored) {}
        }
        new ClassPulseServer().start(port);
    }

    public void start(int port) throws IOException {
        loadFromDisk();
        HttpServer server = HttpServer.create(new InetSocketAddress("0.0.0.0", port), 0);
        server.createContext("/api/register", this::handleRegister);
        server.createContext("/api/login", this::handleLogin);
        server.createContext("/api/logout", this::handleLogout);
        server.createContext("/api/sessions", this::handleSessions);
        server.createContext("/api/health", this::handleHealth);
        server.setExecutor(java.util.concurrent.Executors.newFixedThreadPool(8));
        server.start();
        System.out.println("ClassPulse backend listening on http://0.0.0.0:" + port);
    }

    /**
     * Loads all persisted records. Relationships are validated (orphans
     * reported and skipped); malformed records never crash startup.
     * Authentication tokens are intentionally NOT persisted — teachers
     * simply log in again after a restart.
     */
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
            System.err.println("[FileManager] starting with empty in-memory state; saves will retry.");
        }
    }

    /** Best-effort synchronous save of every store after a mutating request. */
    private void persistAll() {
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

    // ---------------- handlers ----------------

    private void handleRegister(HttpExchange exchange) throws IOException {
        if (!"POST".equals(exchange.getRequestMethod())) { sendMethodNotAllowed(exchange); return; }
        TeacherLogin login;
        try {
            login = gson.fromJson(body(exchange), TeacherLogin.class);
        } catch (RuntimeException e) {
            sendJson(exchange, 400, error("Request body must be valid JSON."));
            return;
        }
        try {
            TeacherAccount account = accountManager.register(login);
            String token = accountManager.issueToken(account.getTeacherId());
            persistAll();
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("token", token);
            data.put("teacher", teacherView(account));
            sendJson(exchange, 200, ok(data));
        } catch (exceptions.InvalidResponseException e) {
            sendJson(exchange, 400, error(e.getMessage()));
        }
    }

    private void handleLogin(HttpExchange exchange) throws IOException {
        if (!"POST".equals(exchange.getRequestMethod())) { sendMethodNotAllowed(exchange); return; }
        TeacherLogin login;
        try {
            login = gson.fromJson(body(exchange), TeacherLogin.class);
        } catch (RuntimeException e) {
            sendJson(exchange, 400, error("Request body must be valid JSON."));
            return;
        }
        TeacherAccount account = accountManager.login(login);
        if (account == null) {
            sendJson(exchange, 401, error("Invalid email or password."));
            return;
        }
        String token = accountManager.issueToken(account.getTeacherId());
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("token", token);
        data.put("teacher", teacherView(account));
        sendJson(exchange, 200, ok(data));
    }

    private void handleLogout(HttpExchange exchange) throws IOException {
        if (!"POST".equals(exchange.getRequestMethod())) { sendMethodNotAllowed(exchange); return; }
        String token = bearerToken(exchange);
        boolean revoked = token != null && accountManager.revokeToken(token);
        sendJson(exchange, revoked ? 200 : 401, revoked ? ok(null) : error("Invalid token."));
    }

    private void handleSessions(HttpExchange exchange) throws IOException {
        String teacherId = authenticate(exchange);
        if (teacherId == null) { sendJson(exchange, 401, error("Authentication required.")); return; }
        String path = exchange.getRequestURI().getPath();
        try {
            if ("POST".equals(exchange.getRequestMethod()) && "/api/sessions".equals(path)) {
                Map<String, String> payload;
                try {
                    payload = gson.fromJson(body(exchange), Map.class);
                } catch (RuntimeException e) {
                    sendJson(exchange, 400, error("Request body must be valid JSON."));
                    return;
                }
                Object titleObj = payload == null ? null : payload.get("title");
                if (!(titleObj instanceof String) || ((String) titleObj).isBlank()) {
                    sendJson(exchange, 400, error("A session title is required."));
                    return;
                }
                String title = (String) titleObj;
                Object courseObj = payload.get("course");
                String course = courseObj instanceof String ? (String) courseObj : "";
                ClassroomSession session = sessionManager.createSession(
                        teacherId, title, course, System.currentTimeMillis());
                persistAll();
                sendJson(exchange, 200, ok(sessionMap(session)));
            } else if ("GET".equals(exchange.getRequestMethod()) && "/api/sessions".equals(path)) {
                ClassroomSession[] list = sessionManager.listByTeacher(teacherId);
                Map<String, Object>[] arr = new Map[list.length];
                for (int i = 0; i < list.length; i++) arr[i] = sessionMap(list[i]);
                Map<String, Object> data = new LinkedHashMap<>();
                data.put("sessions", arr);
                sendJson(exchange, 200, ok(data));
            } else {
                sendMethodNotAllowed(exchange);
            }
        } catch (InvalidSessionException e) {
            sendJson(exchange, 400, error(e.getMessage()));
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
        sendJson(exchange, 200, ok(data));
    }

    // ---------------- helpers ----------------

    /** Resolves the Authorization bearer token to a teacher ID, or null. */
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
        return view; // never exposes password hash or salt
    }

    private Map<String, Object> sessionMap(ClassroomSession session) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", session.getSessionId());
        map.put("joinCode", session.getJoinCode());
        map.put("title", session.getTitle());
        map.put("course", session.getCourse());
        map.put("teacherId", session.getTeacherId());
        map.put("createdAt", session.getCreatedAt());
        map.put("status", session.getStatus());
        return map;
    }

    private Map<String, Object> ok(Map<String, Object> data) {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("ok", true);
        if (data != null) res.putAll(data);
        return res;
    }

    private Map<String, Object> error(String message) {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("ok", false);
        res.put("error", message);
        return res;
    }

    private String body(HttpExchange exchange) throws IOException {
        return new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
    }

    private void sendJson(HttpExchange exchange, int status, Map<String, Object> payload) throws IOException {
        byte[] bytes = gson.toJson(payload).getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream out = exchange.getResponseBody()) {
            out.write(bytes);
        }
    }

    private void sendMethodNotAllowed(HttpExchange exchange) throws IOException {
        sendJson(exchange, 405, error("Method not allowed."));
    }
}
