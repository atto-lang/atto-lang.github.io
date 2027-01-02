import dev.oreslang.compiler.ActorProgramAotCompiler;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

public class QuizNegative {
 public static void main(String[] args) throws Exception {
  Path root=Path.of(args[0]).toAbsolutePath();
  Path output=Files.createDirectory(Path.of(args[1]));
  int failures=0;
  for (String name : List.of("exclusive", "read-only", "valid-counter", "type", "undeclared", "unknown-field", "wrong-guard")) {
   Path entry = root.resolve(name+"/input.atto");
   Path classes = output.resolve(name);
   boolean shouldCompile = name.equals("exclusive") || name.equals("valid-counter");
   if (!Files.isRegularFile(entry)) throw new java.io.IOException("Missing input "+name);
   boolean accepted=false;
   String detail;
   try {
    detail=ActorProgramAotCompiler.compile(entry, System.getenv(), classes).binaryName();
    accepted=true;
   } catch (IllegalArgumentException rejected) {
    detail=rejected.toString().replace(entry.toString(),"input.atto").replace('\n',' ');
    String reason = switch(name) {
     case "read-only" -> "E_MUTABILITY";
     case "type" -> "BOOL but expected INT";
     case "undeclared" -> "missing matching using state.read/write authority";
     case "unknown-field" -> "unknown sealed state field";
     case "wrong-guard" -> "read-only or immutable state assignment";
     default -> throw rejected;
    };
    if (!detail.contains(reason)) throw rejected;
   }
   if (accepted != shouldCompile) failures++;
   System.out.printf("%s\t%s\t%s\t%s%n",name,shouldCompile?"ACCEPT":"REJECT",accepted?"ACCEPT":"REJECT",detail);
  }
  if(failures!=0) throw new AssertionError(failures+" unexpected admission decisions");
 }
}
