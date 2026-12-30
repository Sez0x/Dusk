package online.draftworks.dusk.community;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Objects;

// Standalone JVM tests. Compile with android/Effort.java and run this class.
public final class EffortTest {
    private static void check(boolean supported, String family, List<?> values, Object... expected) {
        for (Effort effort : Effort.values()) {
            Object actual = effort.thinking(values, supported, family);
            if (!Objects.equals(actual, expected[effort.ordinal()]))
                throw new AssertionError(effort + " on " + values + " returned " + actual);
        }
    }

    public static void main(String[] args) {
        check(false, "", Collections.emptyList(), null, null, null, null);
        check(true, "custom", Collections.emptyList(), false, false, true, true);
        check(true, "gpt-oss", Collections.emptyList(), "low", "medium", "high", "high");
        check(true, "gptoss", Arrays.asList(true, false), false, false, true, true);
        check(false, "", Arrays.asList(true), true, true, true, true);
        check(true, "", Arrays.asList(false), null, null, null, null);
        check(false, "", Arrays.asList("direct", "deep"), "direct", "direct", "deep", "deep");
        check(true, "", Arrays.asList("a", "a", "b", "c"), "a", "b", "c", "c");
        check(false, "", Arrays.asList("a", "b", "c", "MAX"), "a", "b", "c", "MAX");
        check(true, "", Arrays.asList("a", "b", "c", "d", "e"), "a", "b", "d", "e");
        check(true, "", Arrays.asList(true, "high"), null, null, null, null);
        check(true, "", Arrays.asList("bad level"), null, null, null, null);
        check(true, "", Collections.nCopies(33, "max"), null, null, null, null);
        if (!Effort.rejected("Model does not support thinking") ||
                !Effort.rejected("Invalid think value") ||
                Effort.rejected("Invalid model") || Effort.rejected("Thinking failed"))
            throw new AssertionError("Only an explicit rejection can retry the prompt");
    }
}
