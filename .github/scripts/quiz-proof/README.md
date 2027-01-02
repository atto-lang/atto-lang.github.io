# Quiz checks and local compiler observations

Run from the site root. The Rust checker uses Node to load the same quiz declarations as the browser. It checks duplicate prompts and choices, missing hints or explanations, incomplete distractor feedback, answer counts, known ambiguous phrases and missing glossary entries for uppercase abbreviations. Set ATTO_SPEC to a local spec checkout for file existence checks. These checks cannot decide whether an explanation teaches the right concept.

```bash
proof=.github/scripts/quiz-proof
export ATTO_SPEC="$PWD/../atto-spec"
export QUIZ_TOOLS=$(mktemp -d)
export CARGO_TARGET_DIR="$QUIZ_TOOLS/target"
cargo run --locked --manifest-path "$proof/Cargo.toml"
```

## Local observations

All 18 programs ran in Chromium through the site's compiler and runner workers. [Browser observations](browser.txt) give the compiler digest, each exact source SHA-256 and the return value or stdout. The compiler receipt identifies atto-source.rs commit 6b1c6785a51022f503fc06229301f8cf3f2b0e90. The browser can run actor examples that the local Rust CLI rejected.

[Separate local results](results.tsv) cover the four calculations, ten runnable question examples in bank order, three corrected functions and corrected receipt. Rows record process status, expected and actual output. [Diagnostics](diagnostics.tsv) summarize failures. These are local observations against available builds on macOS arm64. Several sibling checkouts had unrelated edits and prebuilt executables. This is neither a certification of their current main branches nor evidence that every other profile rejects these programs.

| Profile | Passed | Scope |
| --- | ---: | --- |
| Rust attoc | 13/18 | Wasm, integer or string printing. Five actor sources rejected at handle_state. |
| Cranelift | 4/18 | attoc-cranelift run. Mailbox runtime unsupported, printed examples rejected. |
| LLVM | 4/18 | atto-llvm emits IR, Clang links on the host. Standalone runtime does not lower these actor and I/O examples. |
| .NET | 4/18 | Structured CIL and GuestMain on .NET 10. No stdio binding or matching actor lowering in this path. |
| Java | 4/18 | DirectTupleNativeAotV1 emits C, Clang links the entry point. Restricted scalar profile. |
| Forge | 4/18 | forge_scalar emits C++20. Printed examples and actor syntax rejected. |
| Wasm host | 4/18 | atto-runtime.wasm pure scalar runner on Rust output. Five missing inputs and nine unsupported import profiles. This is a host, not an independent compiler. |

The native LLVM and CIL tests use the small positive return values 32, 40, 20 and 50 as process statuses. This technique cannot compare arbitrary signed integers. The other tests require stdout. An unexecuted input counts as a failed observation. Do not remove the nonportable inputs to obtain a green result.

## Reproduce

Place sibling compiler repositories beside the website as named in guest.sh. Build their debug tools first, including .NET GuestMain, and set DOTNET_ROOT to a .NET 10 installation. The Wasm host checkout here retains its historical directory name. Java requires JDK 25, Maven and generated sources from the compiler build. Use a clean temporary directory for each run.

```bash
cmake -S ../atto-source.forge -B "$QUIZ_TOOLS/forge" -G Ninja
cmake --build "$QUIZ_TOOLS/forge" --target forge_scalar -j2
(cd ../atto-source.java && mvn -q dependency:build-classpath -Dmdep.outputFile="$QUIZ_TOOLS/java.cp")
mkdir "$QUIZ_TOOLS/jsrc" "$QUIZ_TOOLS/classes" "$QUIZ_TOOLS/run"
ln -s "$PWD/../atto-source.java/src/main/java/dev" "$QUIZ_TOOLS/jsrc/dev"
javac -proc:none -d "$QUIZ_TOOLS/classes" -Xprefer:source \
  -cp "$(cat "$QUIZ_TOOLS/java.cp"):../atto-source.java/target/classes" \
  -sourcepath "$QUIZ_TOOLS/jsrc:../atto-source.java/target/generated-sources/annotations" "$proof/Emit.java"
cp "$proof/host.c" "$QUIZ_TOOLS/"
cargo run --locked --manifest-path "$proof/Cargo.toml" -- "$QUIZ_TOOLS/run" > "$QUIZ_TOOLS/report.tsv"
```

The last command exits nonzero on any mismatch. The directories contain the source, raw output, stderr and emitted artifacts. With Playwright installed and a local site preview running, check those exact inputs independently.

```bash
node "$proof/browser.mjs" "$QUIZ_TOOLS/run" "$QUIZ_TOOLS/report.tsv" http://127.0.0.1:8080
```

For the five comparison programs, use the following commands. Each printed 2 and then 7 for the default pair. The browser executes only the Atto counterpart.

```bash
mkdir "$QUIZ_TOOLS/peers"
cargo run --locked --manifest-path "$proof/Cargo.toml" -- "$QUIZ_TOOLS/peers" peers
cd "$QUIZ_TOOLS/peers"
rustc counter.rs && ./counter
erlc counter.erl && erl -noshell -s counter main -s init stop
go run counter.go
java Counter.java
swift counter.swift
```
