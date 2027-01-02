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

All 18 programs ran in Chromium through the site's compiler and runner workers. [Browser observations](browser.txt) give the compiler digest, each exact source SHA-256 and the return value or stdout. The compiler receipt identifies atto-source.rs commit 6b1c6785a51022f503fc06229301f8cf3f2b0e90. The five actor examples now declare their fields inside a state block. All 18 also passed through the Rust CLI and the Wasm tenant host with a separate state runtime for each guest instance.

[Separate local results](results.tsv) cover the four calculations, ten runnable question examples in bank order, three corrected functions and corrected receipt. Rows record process status, expected and actual output. [Diagnostics](diagnostics.tsv) summarize failures. These are local observations against available builds on macOS arm64. Several sibling checkouts had unrelated edits and prebuilt executables. This is neither a certification of their current main branches nor evidence that every other profile rejects these programs.

| Profile | Passed | Scope |
| --- | ---: | --- |
| Rust attoc | 18/18 | Wasm with the tenant host and per-instance state runtime. |
| Cranelift | 4/18 | attoc-cranelift run. Mailbox runtime unsupported, printed examples rejected. |
| LLVM | 4/18 | atto-llvm emits IR, Clang links on the host. Standalone runtime does not lower these actor and I/O examples. |
| .NET | 4/18 | Structured CIL and GuestMain on .NET 10. No stdio binding or matching actor lowering in this path. |
| Java | 4/18 | DirectTupleNativeAotV1 emits C, Clang links the entry point. Restricted scalar profile. |
| Forge | 4/18 | forge_scalar emits C++20. Printed examples and actor syntax rejected. |
| Wasm host | 4/18 | atto-runtime.wasm pure scalar runner on Rust output. All 14 printed-output modules require imports outside this pure scalar profile. This is a host, not an independent compiler. |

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

## Additional execution profiles

[Supplemental runs](supplement.tsv) and [tenant output](tenant.txt) use the same source and expected outputs. Keep each profile separate when comparing results. The compiler entry point and runtime linkage materially affect which source programs work.

- The LLVM C++ frontend with its native string region passed 11/18. It rejected serial actors, the local mutation and the loop.
- Cranelift nominal object emission linked to the native runtime passed 13/18. The five actor sources lack the critical state effect required by this profile.
- The direct .NET CIL compiler at 9facee22583602070796c9b01c87b05ed81ba473 with standard I/O permission passed 9/18. It rejected the actor syntax, string branch and several control-flow forms.
- The Wasm repository’s tenant runtime with the website’s pinned Rust compiler passed 18/18, including actor mail delivery. This uses the same compiler as Play with a different host.
- The Java Truffle launcher passed 13/18 and rejected the five actors because it lacks sealed state lowering. It runs separately from the direct Java AOT tests. Its output must never be counted as native AOT evidence.

[Forge admission](forge-admission.txt) records input name, emission mode, status and diagnostic for the 14 inputs rejected by forge_scalar. The alternate oresforge compiler rejected those inputs before emitting arm64 assembly. Reproduce with `oresforge emit-actor-blocks-asm arm64 input.atto` for serial actors and `oresforge emit-call-asm arm64 input.atto` for the other printed-output examples. These are admission failures, never guest runs.

Reproduce the extra checks with the same tools directory. The native runtime comes from the LLVM checkout. Build the CIL compiler separately from oresnet. Each Cargo command needs a fresh result directory and reports mismatches with a nonzero status.

```bash
runtime=../atto-source.llvm/src/main/cpp/oreslang/runtime
clang -c "$runtime/NativeStringRegion.c" -o "$QUIZ_TOOLS/region.o"
clang -O1 -pthread -I "$runtime/.." -I "$runtime/../.." -c "$runtime/NativeRecordRegion.c" -o "$QUIZ_TOOLS/record.o"
"$DOTNET_ROOT/dotnet" build ../atto-source.net/compiler/Atto.Cil.Compiler/Atto.Cil.Compiler.csproj -c Release -o "$QUIZ_TOOLS/cil"
for profile in hosted nominal cil truffle; do
  mkdir "$QUIZ_TOOLS/$profile"
  cargo run --locked --manifest-path "$proof/Cargo.toml" -- "$QUIZ_TOOLS/$profile" "$profile" > "$QUIZ_TOOLS/$profile.tsv" || echo "Inspect $profile failures"
done
node "$proof/tenant.mjs" "$PWD/.." "$QUIZ_TOOLS/run"
```

For the state-block update, the actors profile reran all five changed inputs across four supplemental backends. The other 13 rows per backend retained their earlier results after a byte comparison. The tenant test verifies both compiler bytes and every input digest before execution. You can optionally supply a third argument naming a local Rust attoc for a separate single-source run. That test uses the CLI’s own emitted guest bytes.

## Isolated CLI rebuild

A fresh archive of atto-source.rs commit 8fe318297fadd35b149c09ce99db0ed2705f8f08 built with `CARGO_PROFILE_DEV_DEBUG=0 CARGO_INCREMENTAL=0 cargo build --locked --offline --bin attoc -j 2` on macOS arm64. Local attoc SHA-256 was `c7a411a04c8c5904ae935a957054970a01b04d047e3e8d920f809400a0eb902d`. Running tenant.mjs with this CLI produced a byte-for-byte match with tenant.txt for all 18 cases. The CLI emits state hooks for actors. The test adapter uses a fresh host state runtime per Wasm instance and requires successful completion of every runtime after mailbox drain. Play uses its own pinned compiler and existing guest admission rules.
