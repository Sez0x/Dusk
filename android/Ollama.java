package online.draftworks.dusk.community;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLException;

/** One cancellable request to the user's configured Ollama server. */
final class Ollama {
    static final int MAX_PROMPT = 16_384, MAX_REPLY = 32_768, MAX_THREAD = 65_536;
    private static final int MAX_RESPONSE = 2 * 1024 * 1024;
    private final String origin;
    private volatile HttpsURLConnection connection;
    private volatile boolean stopped;

    static final class Turn {
        final String question, answer;
        Turn(String question, String answer) {
            this.question = question;
            this.answer = answer;
        }
    }

    static class Problem extends Exception {
        private static final long serialVersionUID = 1L;
        Problem(String message) { super(message); }
    }

    private static final class UnsupportedThinking extends Problem {
        private static final long serialVersionUID = 1L;
        UnsupportedThinking() { super("Unsupported thinking level."); }
    }

    Ollama(String address) { origin = ServerAddress.parse(address); }

    void cancel() {
        stopped = true;
        final HttpsURLConnection active = connection;
        // disconnect() can block in the network stack. Never call it on the UI thread.
        if (active != null) new Thread(active::disconnect, "Dusk-stop").start();
    }

    private JSONObject readJSON(InputStream in) throws IOException, Problem, JSONException {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        for (int n; (n = in.read(buf)) != -1;) {
            if (stopped) throw new Problem("Stopped.");
            if (bytes.size() + n > MAX_RESPONSE) throw new Problem("The server response exceeded 2 MiB.");
            bytes.write(buf, 0, n);
        }
        return new JSONObject(bytes.toString("UTF-8"));
    }

    private JSONObject request(String action, JSONObject body) throws Problem, JSONException {
        boolean metadata = action.equals("show");
        try {
            HttpsURLConnection http = (HttpsURLConnection) new URL(origin + "/api/" + action).openConnection();
            connection = http;
            try {
                if (stopped) throw new Problem("Stopped.");
                http.setInstanceFollowRedirects(false);
                http.setUseCaches(false);
                http.setConnectTimeout(metadata ? 5_000 : 12_000);
                http.setReadTimeout(metadata ? 5_000 : body == null ? 15_000 : 180_000);
                http.setRequestProperty("Accept", "application/json");
                if (body != null) {
                    byte[] data = body.toString().getBytes(StandardCharsets.UTF_8);
                    http.setRequestMethod("POST");
                    http.setDoOutput(true);
                    http.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                    http.setFixedLengthStreamingMode(data.length);
                    try (OutputStream out = http.getOutputStream()) {
                        if (stopped) throw new Problem("Stopped.");
                        out.write(data);
                    }
                }
                int status = http.getResponseCode();
                if (status >= 300 && status < 400)
                    throw new Problem("Redirect blocked. Use the direct HTTPS address of your Ollama server.");
                if (metadata && status != 200) return new JSONObject(); // Older bridges lack /api/show.
                if (status == 400 && body != null && body.has("think")) {
                    try (InputStream error = http.getErrorStream()) {
                        if (error != null && Effort.rejected(readJSON(error).optString("error","")))
                            throw new UnsupportedThinking();
                    } catch (JSONException ignored) { /* Keep the original HTTP error. */ }
                }
                if (status != 200)
                    throw new Problem("The server returned HTTP " + status + ". Check the server address and model.");
                try (InputStream in = http.getInputStream()) {
                    JSONObject data = readJSON(in);
                    if (metadata && !data.isNull("error")) return new JSONObject();
                    if (!data.isNull("error")) throw new Problem("Ollama reported an error. Refresh models and try again.");
                    return data;
                } catch (JSONException | Problem e) {
                    if (metadata && !stopped) return new JSONObject();
                    throw e;
                }
            } finally {
                connection = null;
                http.disconnect();
            }
        } catch (SSLException e) {
            throw new Problem("Unable to verify the server’s HTTPS connection. Check its hostname and certificate.");
        } catch (SocketTimeoutException e) {
            if (metadata && !stopped) return new JSONObject();
            throw new Problem("Ollama timed out. Check your connection or try a smaller model.");
        } catch (IOException e) {
            if (metadata && !stopped) return new JSONObject();
            throw new Problem("Couldn’t reach Ollama. Check the server address and your private network.");
        }
    }

    ArrayList<String> models() throws Problem, JSONException {
        JSONArray list = request("tags", null).getJSONArray("models");
        LinkedHashSet<String> names = new LinkedHashSet<>();
        for (int i = 0; i < list.length(); i++) {
            JSONObject entry = list.optJSONObject(i);
            if (entry == null || !(entry.opt("name") instanceof String)) continue;
            String name = entry.getString("name");
            boolean remote = !entry.optString("remote_model", "").isEmpty()
                    || !entry.optString("remote_host", "").isEmpty();
            if (ServerAddress.localModel(name, remote)) names.add(name);
        }
        return new ArrayList<>(names);
    }

    private static JSONObject message(String role, String text) throws JSONException {
        return new JSONObject().put("role", role).put("content", text);
    }

    private Object thinking(String model, Effort effort) throws Problem, JSONException {
        JSONObject info = request("show", new JSONObject().put("model", model));
        JSONObject details = info.optJSONObject("details");
        JSONObject thinking = info.optJSONObject("thinking");
        JSONArray values = thinking == null ? null : thinking.optJSONArray("values");
        ArrayList<Object> levels = new ArrayList<>();
        if (values != null) {
            if (values.length() > 32) return null;
            for (int i = 0; i < values.length(); i++) levels.add(values.opt(i));
        }
        boolean supported = false;
        JSONArray caps = info.optJSONArray("capabilities");
        if (caps != null) for (int i = 0; i < caps.length(); i++)
            if ("thinking".equals(caps.opt(i))) supported = true;
        return effort.thinking(levels, supported, details == null ? "" : details.optString("family",""));
    }

    String chat(String model, List<Turn> thread, String prompt, boolean code, Effort effort)
            throws Problem, JSONException {
        if (!ServerAddress.localModel(model, false)) throw new Problem("Choose an installed model.");
        if (prompt.trim().isEmpty() || prompt.length() > MAX_PROMPT)
            throw new Problem("Enter a message of up to 16,384 characters.");
        JSONArray messages = new JSONArray();
        String instructions = code ? "You are Dusk, a coding assistant. Explain code and suggest changes to snippets pasted here. You cannot access files, run commands or apply edits. " : "";
        messages.put(message("system", instructions + effort.guidance));
        int total = prompt.length();
        for (Turn turn : thread) {
            total += turn.question.length() + turn.answer.length();
            messages.put(message("user", turn.question));
            messages.put(message("assistant", turn.answer));
        }
        if (total >= MAX_THREAD) throw new Problem("This conversation is full. Copy it and start a new chat.");
        messages.put(message("user", prompt));
        JSONObject body = new JSONObject().put("model", model).put("messages", messages).put("stream", false);
        Object think = thinking(model, effort);
        if (think != null) body.put("think", think);
        JSONObject result;
        try {
            result = request("chat", body);
        } catch (UnsupportedThinking e) {
            body.remove("think");
            result = request("chat", body);
        }
        Object content = result.getJSONObject("message").opt("content");
        if (!(content instanceof String) || ((String) content).trim().isEmpty())
            throw new Problem("The model returned no text. Try a different model.");
        String answer = (String) content;
        if (answer.length() > MAX_REPLY)
            throw new Problem("The reply exceeded 32,768 characters. Ask for a shorter answer.");
        if (total + answer.length() > MAX_THREAD)
            throw new Problem("This conversation is full. Copy it and start a new chat.");
        return answer;
    }
}
