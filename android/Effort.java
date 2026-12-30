package online.draftworks.dusk.community;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.regex.Pattern;

/** Request-only reasoning guidance. Never part of a saved or copied turn. */
enum Effort {
    LOW("Low", "Use minimal reasoning and answer directly."),
    MEDIUM("Medium", "Reason through the request and check the main constraints."),
    HIGH("High", "Reason carefully and check assumptions and edge cases before answering."),
    ULTRA("Ultra", "Reason in depth. Consider alternatives and independently verify the result against every requirement.");

    final String label, guidance;

    Effort(String label, String instruction) {
        this.label = label;
        guidance = instruction + " Return only the final answer, without private reasoning.";
    }

    private static final Pattern LEVEL = Pattern.compile("[a-zA-Z][a-zA-Z0-9_-]{0,31}");
    private static final Pattern THINK = Pattern.compile("(?i)\\bthink(?:ing)?\\b");
    private static final Pattern REJECTED = Pattern.compile(
            "(?i)not support|unsupported|invalid|not allowed|not available|unknown|must be|not valid");

    static boolean rejected(String error) {
        return THINK.matcher(error).find() && REJECTED.matcher(error).find();
    }

    // Return null to omit think. Only older servers need the family fallback.
    Object thinking(List<?> advertised, boolean supported, String family) {
        if (advertised.size() > 32) return null;
        List<?> levels = new ArrayList<>(new LinkedHashSet<>(advertised));
        if (levels.isEmpty()) {
            if (!supported) return null;
            if ("gptoss".equalsIgnoreCase(family) || "gpt-oss".equalsIgnoreCase(family))
                levels = Arrays.asList("low", "medium", "high");
            else return ordinal() >= HIGH.ordinal();
        }
        if (levels.contains(true) || levels.contains(false)) {
            for (Object value : levels) if (!(value instanceof Boolean)) return null;
            if (!levels.contains(true)) return null;
            return !levels.contains(false) || ordinal() >= HIGH.ordinal();
        }
        for (Object value : levels)
            if (!(value instanceof String) || !LEVEL.matcher((String) value).matches()) return null;
        int index = levels.size() == 3 ? Math.min(ordinal(), 2)
                : (int) Math.round(ordinal() * (levels.size()-1) / 3.0);
        return levels.get(index);
    }
}
