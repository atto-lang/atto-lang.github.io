import dev.oreslang.compiler.DirectTupleNativeAotV1;
import java.nio.file.*;
class Emit { public static void main(String[] a) throws Exception {System.out.print(DirectTupleNativeAotV1.emitC(Files.readString(Path.of(a[0]))));}}
