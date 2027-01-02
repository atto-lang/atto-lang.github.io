#!/usr/bin/env bash
# Run from the site root. Only fetch the public, pinned dependencies of this job.
set -euo pipefail
profile=$1
proof="$PWD/.github/scripts/quiz-proof"
case "$profile" in rust|graphs|forge|net|java) ;; *) exit 64 ;; esac
report=$PWD/observations
mkdir "$report"
work=$(mktemp -d "${RUNNER_TEMP:-/tmp}/quiz-$profile.XXXXXXXX")
export QUIZ_TOOLS="$work" QUIZ_SOURCES="$work/sources"
mkdir "$QUIZ_SOURCES"
export CARGO_PROFILE_DEV_DEBUG=0 CARGO_INCREMENTAL=0
unset CARGO_TARGET_DIR FORGE_SOURCE
fetch_source() {
  local repository=$1 revision=$2 dest=$3
  mkdir "$dest"
  git init -q "$dest"
  git -C "$dest" fetch -q --no-tags --depth=1 "https://github.com/atto-lang/$repository.git" "$revision"
  git -C "$dest" checkout -q --detach FETCH_HEAD
  test "$(git -C "$dest" rev-parse HEAD)" = "$revision"
  printf '%s\t%s\n' "$repository" "$revision" | tee -a "$report/revisions.tsv"
}
git rev-parse HEAD > "$report/site.sha"
cp "$proof/browser.txt" "$report/"
cargo build --manifest-path "$proof/Cargo.toml" --locked
quiz="$proof/target/debug/quiz-proof"
rustc --edition 2021 "$proof/rejections.rs" -o "$work/reject"
matrix() {
  mkdir -p "$work/$1"
  "$quiz" "$work/$1" "$2" | tee "$report/$2.tsv"
}
reject() {
  "$work/reject" "$2" "$work/$3" "$work/negative-$1" "$1" | tee "$report/rejections-$1.tsv"
}
case "$profile" in
  rust)
    fetch_source atto-source.rs 8fe318297fadd35b149c09ce99db0ed2705f8f08 "$QUIZ_SOURCES"/atto-source.rs
    fetch_source atto-runtime.wasm a897fa76c477d9a0c8ea0f52096ff14cc0a624e3 "$QUIZ_SOURCES"/atto-source.wasm
    cargo build --locked --manifest-path "$QUIZ_SOURCES"/atto-source.rs/Cargo.toml --bin attoc
    matrix inputs export
    node "$proof/tenant.mjs" "$QUIZ_SOURCES" "$work/inputs" | tee "$report/play.tsv"
    attoc="$QUIZ_SOURCES"/atto-source.rs/target/debug/attoc
    node "$proof/tenant.mjs" "$QUIZ_SOURCES" "$work/inputs" "$attoc" | tee "$report/rust.tsv"
    reject rs "$attoc" inputs
    ;;
  graphs)
    fetch_source atto-source.cranelift ab62fb6fb8b3ee5d90448cebdb6c56861a3127e6 "$QUIZ_SOURCES"/atto-source.cranelift
    fetch_source atto-source.llvm 7e987ba6c41b5b4bb06cf30ad22a31370f081353 "$QUIZ_SOURCES"/atto-source.llvm
    cargo build --locked --manifest-path "$QUIZ_SOURCES"/atto-source.cranelift/Cargo.toml --bin attoc-cranelift
    cargo build --locked --manifest-path "$QUIZ_SOURCES"/atto-source.llvm/nominal-compiler/Cargo.toml --bin atto-llvm
    rt="$QUIZ_SOURCES"/atto-source.llvm/src/main/cpp/oreslang/runtime
    "${CLANG:-clang}" -c "$rt/NativeStringRegion.c" -o "$work/region.o"
    "${CLANG:-clang}" -O1 -pthread -I "$rt/.." -I "$rt/../.." -c "$rt/NativeRecordRegion.c" -o "$work/record.o"
    matrix inputs graphs
    matrix inputs carriers
    reject llvm "$QUIZ_SOURCES"/atto-source.llvm/nominal-compiler/target/debug/atto-llvm inputs
    reject cranelift "$QUIZ_SOURCES"/atto-source.cranelift/target/debug/attoc-cranelift inputs
    ;;
  forge)
    fetch_source atto-source.forge dbdea7ce8cc30c4aff18cef01bfc531a7708e7c5 "$QUIZ_SOURCES"/atto-source.forge
    cmake -S "$QUIZ_SOURCES"/atto-source.forge -B "$work/forge"
    cmake --build "$work/forge" --target forge_scalar oresforge_scalar_actor -j2
    matrix inputs forge-hosted
    ;;
  net)
    fetch_source atto-source.net c3c89bed49912361ac083fa02f4b9f3497439c18 "$work/nt"
    dotnet build "$work/nt/runtime/Ores.Net.Runtime.Http" -c Release -o "$work/nom-runtime"
    dotnet build "$work/nt/compiler/Ores.Net.Compiler" -c Release -o "$work/nom-compiler"
    matrix inputs net-nominal
    rustc --edition 2021 "$proof/native-bundle.rs" -o "$work/bundle"
    "$work/bundle" "$work/inputs" "$work/net-aot"
    dotnet publish "$work/net-aot/Quiz.csproj" -c Release -r linux-x64 -o "$work/native-net"
    file "$work/native-net/Quiz"
    matrix inputs net-native
    ;;
  java)
    fetch_source atto-source.java 19b783de215407fb327c13988ce1b9d0dea32b88 "$work/jmain"
    (cd "$work/jmain" && mvn -B -ntp -DskipTests compile dependency:build-classpath -Dmdep.outputFile="$work/jmain.cp")
    matrix inputs export
    collect_java_results() {
      local j
      for j in java-class java-native; do
        if test -f "$work/java/$j/results.tsv"; then
          cp "$work/java/$j/results.tsv" "$report/$j.tsv"
        fi
      done
    }
    trap collect_java_results EXIT
    "$work/reject" - "$work/inputs" "$work/controls" fixtures
    cp_java="$work/jmain/target/classes:$(cat "$work/jmain.cp")"
    javac -proc:none -cp "$cp_java" -d "$work" "$proof/QuizNegative.java"
    java -cp "$work:$cp_java" QuizNegative "$work/controls" "$work/java-negative" | tee "$report/rejections-java.tsv"
    bash "$proof/java-aot.sh" "$work/jmain" "$work/jmain.cp" "$work/inputs" "$proof/browser.txt" "$work/java"
    rustc --edition 2021 "$proof/verify-schedule.rs" -o "$work/verify-schedule"
    for suite in schedule schedule-native; do
      bash "$proof/$suite.sh" "$work/jmain" "$work/java" > "$work/$suite.tsv"
      "$work/verify-schedule" "$proof/browser.txt" "$work/$suite.tsv" | tee "$report/java-$suite.tsv"
    done
    ;;
esac
