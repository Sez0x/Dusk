package online.draftworks.dusk.community;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;

/** An origin only. The app supplies the two permitted API paths. */
final class ServerAddress {
    static String parse(String input) {
        String raw = input == null ? "" : input.trim();
        try {
            URI uri = new URI(raw).parseServerAuthority();
            String host = uri.getHost();
            int port = uri.getPort();
            if (raw.length() <= 512 && "https".equalsIgnoreCase(uri.getScheme())
                    && host != null && !host.isEmpty() && uri.getRawUserInfo() == null
                    && uri.getRawQuery() == null && uri.getRawFragment() == null
                    && ("".equals(uri.getRawPath()) || "/".equals(uri.getRawPath()))
                    && raw.indexOf('%') < 0 && raw.indexOf('\\') < 0
                    && (port == -1 || (port > 0 && port <= 65535))) {
                String authority = host + (port == -1 ? "" : ":" + port);
                if (authority.equalsIgnoreCase(uri.getRawAuthority())) {
                    return "https://" + host.toLowerCase(Locale.ROOT)
                            + (port == -1 || port == 443 ? "" : ":" + port);
                }
            }
        } catch (URISyntaxException ignored) {
            // The exception contains the input, which may contain pasted credentials.
        }
        throw new IllegalArgumentException("Enter an HTTPS address with just the host and optional port. Remove any path, credentials or query.");
    }

    static boolean localModel(String name, boolean remote) {
        String lower = name.toLowerCase(Locale.ROOT);
        return !remote && !name.isEmpty() && name.length() <= 256
                && name.matches("[A-Za-z0-9._:/+-]+")
                && !lower.endsWith(":cloud") && !lower.endsWith("-cloud");
    }

    private ServerAddress() {}
}
