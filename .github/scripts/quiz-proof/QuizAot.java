import dev.oreslang.compiler.ActorProgramAotCompiler;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.concurrent.TimeUnit;
import javax.lang.model.SourceVersion;

// Build all quiz entry points together. Each guest still starts in its own process.
public final class QuizAot {
    private record Example(String id, Path input, String expected) {}

    private static List<Example> inputs(Path root, Path manifest) throws Exception {
        var lines = Files.readAllLines(manifest);
        if (lines.size() != 19 || !lines.getFirst().matches("browser compiler [0-9a-f]{64}"))
            throw new IOException("Expected browser.txt with all 18 source hashes");
        var examples = new ArrayList<Example>();
        var seen = new HashSet<String>();
        for (String line : lines.subList(1, lines.size())) {
            String[] fields = line.split(" ", 3);
            String id = fields[0];
            if (!id.matches("bill-[0-3]|lab-[0-9]|repair-[0-2]|receipt") || !seen.add(id))
                throw new IOException("Unknown or repeated input " + id);
            Path input = root.resolve(id).resolve("input.atto");
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(input));
            if (!HexFormat.of().formatHex(digest).equals(fields[1]))
                throw new IOException("Input changed for " + id);
            String quoted = fields[2];
            if (quoted.length() < 2 || !quoted.startsWith("\"") || !quoted.endsWith("\""))
                throw new IOException("Malformed expected output for " + id);
            examples.add(new Example(id, input, quoted.substring(1, quoted.length()-1).translateEscapes()));
        }
        return examples;
    }

    private static void build(List<Example> examples) throws Exception {
        StringBuilder source = new StringBuilder("""
                public final class QuizBundle {
                    public static void main(String[] args) throws Exception {
                        if (args.length != 1) throw new IllegalArgumentException();
                        switch (args[0]) {
                """);
        for (Example example : examples) {
            Path classes = Path.of("compiled", example.id()).toAbsolutePath();
            var generated = ActorProgramAotCompiler.compile(example.input(), System.getenv(), classes);
            String name = generated.binaryName();
            if (!SourceVersion.isName(name)) throw new IOException("Invalid class " + name);
            source.append("case \"").append(example.id()).append("\" -> ")
                    .append(name).append(".main(new String[0]);\n");
        }
        source.append("default -> throw new IllegalArgumentException();\n} } }\n");
        Files.writeString(Path.of("QuizBundle.java"), source);
    }

    private static boolean alternative(Example ex, String observed) {
        // The middle line of lab-7 belongs to B. A's two lines keep their order.
        String[] e = ex.expected().split("\n");
        return switch (ex.id()) {
            case "lab-6" -> e.length == 2 && observed.equals(String.join("\n", e[1], e[0]));
            case "lab-7" -> e.length == 3 && (observed.equals(String.join("\n", e[1], e[0], e[2]))
                    || observed.equals(String.join("\n", e[0], e[2], e[1])));
            default -> false;
        };
    }

    private static void execute(List<Example> examples, String profile, List<String> argv) throws Exception {
        Path root = Files.createDirectory(Path.of(profile));
        int failures = 0;
        try (var report = Files.newBufferedWriter(root.resolve("results.tsv"), StandardCharsets.UTF_8)) {
            report.write("case\tprofile\texit\tresult\texpected\tobserved\n");
            for (Example ex : examples) {
                List<String> command = new ArrayList<>(argv);
                command.add(ex.id());
                Path stdout = root.resolve(ex.id()+".out");
                var child = new ProcessBuilder(command).redirectOutput(stdout.toFile())
                        .redirectError(root.resolve(ex.id()+".err").toFile()).start();
                if (!child.waitFor(90, TimeUnit.SECONDS)) {
                    child.destroyForcibly().waitFor();
                    throw new IOException("Timeout for " + ex.id());
                }
                String output = Files.readString(stdout).replace("\r\n", "\n");
                String actual = output.endsWith("\n") ? output.substring(0, output.length()-1) : output;
                int status = child.exitValue();
                boolean returnsValue = ex.id().startsWith("bill-");
                boolean validStatus = returnsValue ? output.isEmpty() : status == 0;
                if (returnsValue && validStatus) actual = Integer.toString(status);
                String result = "FAIL";
                if (validStatus && ex.expected().equals(actual)) result = "EXACT";
                else if (validStatus && alternative(ex, actual)) result = "VALID_ORDER";
                else failures++;
                report.write(String.join("\t", ex.id(), profile, Integer.toString(status), result,
                        ex.expected().replace("\n", "\\n"), actual.replace("\n", "\\n"))+"\n");
                report.flush();
            }
        }
        if (failures != 0) throw new IOException(failures+" failed guests in "+profile);
    }

    public static void main(String[] args) throws Exception {
        var examples = inputs(Path.of(args[1]), Path.of(args[2]));
        if (args[0].equals("build")) build(examples);
        else execute(examples, args[0], Arrays.asList(args).subList(3, args.length));
    }
}
