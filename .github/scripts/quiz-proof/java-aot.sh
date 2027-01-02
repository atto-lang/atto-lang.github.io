#!/usr/bin/env bash
# Use JDK 25 on Linux or macOS. The Java checkout needs mvn compile and
# dependency:build-classpath -Dmdep.outputFile=/absolute/path/to/classpath.
set -euo pipefail
if [[ $# -lt 5 || $# -gt 6 || ( $# -eq 6 && "$6" != --jvm-only ) ]]; then
  echo "usage: $0 JAVA_ROOT CLASSPATH_FILE CASES_DIR BROWSER_TXT FRESH_OUTPUT_DIR [--jvm-only]" >&2
  exit 64
fi
script=$(cd "$(dirname "$0")" && pwd -P)
java_root=$(cd "$1" && pwd -P)
cp_file=$(cat "$2")
cases=$(cd "$3" && pwd -P)
manifest="$(cd "$(dirname "$4")" && pwd -P)/$(basename "$4")"
mkdir "$5"
cd "$5"
mkdir scratch
export TMPDIR="$PWD/scratch"
case "$(uname -s)" in
  Linux) suffix=so ;;
  Darwin) suffix=dylib ;;
  *) echo "Unsupported host" >&2; exit 1 ;;
esac
library="$java_root/target/native/liboresthread.$suffix"
test -s "$library"
runtime="$java_root/target/classes"
compiler="$runtime:$cp_file"
javac -proc:none -J-XX:ActiveProcessorCount=2 -cp "$compiler" -d . "$script/QuizAot.java"
driver=(java -Xmx1200m -XX:ActiveProcessorCount=2 --enable-native-access=ALL-UNNAMED
  -Dores.thread.native.path="$library" -cp ".:$compiler" QuizAot)
"${driver[@]}" build "$cases" "$manifest"
for entry in compiled/*; do runtime="$runtime:$entry"; done
javac -proc:none -J-XX:ActiveProcessorCount=2 -cp "$runtime" QuizBundle.java
"${driver[@]}" java-class "$cases" "$manifest" java -Xmx600m -XX:ActiveProcessorCount=2 \
  --enable-native-access=ALL-UNNAMED -Dores.thread.native.path="$library" -cp ".:$runtime" QuizBundle
cat java-class/results.tsv
if [[ "${6-}" == --jvm-only ]]; then exit 0; fi

# No Truffle source launcher or JVM fallback. Only the offline entry points
# and the compiled-actor runtime are supplied to Native Image.
native-image --no-fallback -Ob --parallelism=2 -J-XX:ActiveProcessorCount=2 -J-Xmx2600m \
  -Dores.native.build-mode=aot -Dores.native.ref-mode=compressed32 -H:+UseCompressedReferences \
  --initialize-at-build-time=dev.oreslang.runtime.NativeBuildMode -cp ".:$runtime" QuizBundle quiz-aot
file quiz-aot
"${driver[@]}" java-native "$cases" "$manifest" ./quiz-aot -Dores.thread.native.path="$library"
cat java-native/results.tsv
