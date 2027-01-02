# Quiz checks and local compiler observations

Run from the site root. The Rust checker uses Node to load the same quiz declarations as the browser. It checks duplicate prompts and choices, missing hints or explanations, incomplete distractor feedback, answer counts, known ambiguous phrases and missing glossary entries for uppercase abbreviations. Set ATTO_SPEC to a local spec checkout for file existence checks. These checks cannot decide whether an explanation teaches the right concept.

```bash
proof=.github/scripts/quiz-proof
export ATTO_SPEC="$PWD/../atto-spec"
export QUIZ_TOOLS=$(mktemp -d)
export CARGO_TARGET_DIR="$QUIZ_TOOLS/target"
cargo run --locked --manifest-path "$proof/Cargo.toml"
```

## Compiler conformance · January 2, 2027

The [execution record](execution.tsv) covers the new local builds on macOS arm64. [Earlier hosted runs](hosted.tsv) include the native LLVM and Cranelift observations. [Wasm results](tenant.txt) cover both the pinned browser compiler and a separate Rust CLI rebuild. These are observations of particular builds. They do not establish that the same options are in a released toolchain.

| Path | Same output as Play | Valid results | What ran |
| --- | ---: | ---: | --- |
| Rust | 18 | 18/18 | attoc and the tenant Wasm host |
| Cranelift | 18 | 18/18 | Native object and actor runtime |
| LLVM | 18 | 18/18 | Nominal IR and Clang 22 |
| Forge | 18 | 18/18 | Development build with both hosted profiles |
| Java | 17 | 18/18 | Offline guest classes on the JVM |
| Java Native Image | 17 | 18/18 | GraalVM 25, fallback disabled |
| .NET NativeAOT | 16 | 18/18 | Compiled nominal C# and the .NET 10 native toolchain |

Each counter uses a serial actor. A must print 4 before 5. B can print 9 before, between or after those lines. The second two-actor case permits either 6 then 1 or 1 then 6. The matrix labels these differences VALID_ORDER. It rejects missing lines, duplicates, a change in per-actor order, a wrong value or failed execution. For calculations, the Java record contains the process return value. Other adapters normalize successful execution to status zero. Printed programs must return zero.

The same five counters ran with configured limits 1, 2, 4 and 8 in both native object backends, the JVM and Java Native Image. All 80 runs preserved message counts and serial order. The threads column records requested settings. The runs do not measure how many physical threads executed simultaneously.

For [admission checks](controls.tsv), Rust, LLVM and Cranelift each compiled the valid actor and exclusive borrow. All rejected a write through a shared borrow, incorrect message type, missing write effect, write through a read guard and unknown state field. [Java controls](java-controls.tsv) cover the same sources. The checks require specific diagnostics, so a parser failure alone cannot pass.

### Toolchain details

- Forge development commit [dbdea7ce](https://github.com/atto-lang/atto-source.forge/commit/dbdea7ce8cc30c4aff18cef01bfc531a7708e7c5) combines [#1418](https://github.com/atto-lang/atto-source.forge/pull/1418) and [#1420](https://github.com/atto-lang/atto-source.forge/pull/1420). Its hosted integer actor profile uses one carrier thread. The compiler SHA-256 was 3d00e89b4c087d2c0f23114799b067a58f7d728123128a2c49cf09961a98c511.
- Java at 19b783de215407fb327c13988ce1b9d0dea32b88 emitted entry classes with ActorProgramAotCompiler. Native Image linked them without the source launcher. Executable SHA-256 was 7867d37898ce64e13c8ef62cba7bc9aa397147f6a64ef431e73f2fc8bb9ecf72. Native execution loaded liboresthread and issued a native-access warning.
- .NET at c3c89bed49912361ac083fa02f4b9f3497439c18 emitted the same nominal C# used for CoreCLR. The bundle places each output in its own namespace and launches a fresh process for each input. Native executable SHA-256 was 8cc8f34218d4bde013170d20b2260b4c46caa99d90affde57518f8e5d8e98b24.

### Automation

On each site PR the Rust checker exports the actual quiz programs and verifies each source hash against browser.txt. The weekly and manually dispatched [compiler workflow](../../workflows/quiz-conformance.yml) builds pinned public compiler revisions in independent jobs. [Build commands](check-backend.sh) show the exact pins and invocations. Jobs record per-case output and compiler revisions in their summaries. The CI pins for LLVM and Cranelift use public commits so CI can build them without the local workspace. Keep raw failed runs when changing a pin. A new CI run is separate evidence from the local results above.

For a local check, run one job from the site root. The script fetches public compiler revisions into a new temporary directory under RUNNER_TEMP or /tmp. It leaves sibling checkouts untouched and refuses to overwrite an existing observations directory. Keep or move that directory before another job. The .NET workflow targets Linux x64, so use osx-arm64 for a local Apple Silicon publish. The Java job requires GraalVM 25 and Maven.

```bash
bash .github/scripts/quiz-proof/check-backend.sh forge
```

The separate task comparison in the quiz uses an asynchronous browser entry point. It is outside the 18 synchronous programs. Atto in Chromium, Rust with Tokio 1.55.1, Erlang, Go, Java and Swift each printed 6 for input 5. The page runs only the Atto source.

## Earlier baseline profiles

All 18 programs ran in Chromium through the site's compiler and runner workers. [Browser observations](browser.txt) give the compiler digest, each exact source SHA-256 and the return value or stdout. After the site updated the browser compiler from atto-source.rs 6b1c6785 to b1ea7b5d70d5e8cfd7f1425d2ea4543a4b3ff4fa, Chromium and the tenant host reproduced all 18 results with unchanged source hashes. The five counters declare state.read and state.write. Each copies mail.value to a local before entering the write guard, then reads the updated total under a read guard. All 18 also passed through the Rust CLI and the Wasm tenant host with a separate state runtime for each guest instance.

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
cmake --build "$QUIZ_TOOLS/forge" --target forge_scalar oresforge -j2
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
- Cranelift and LLVM nominal objects use the same native actor runtime in the hosted runs below.
- The direct .NET CIL compiler at 9facee22583602070796c9b01c87b05ed81ba473 with standard I/O permission passed 9/18. It rejected the actor syntax, string branch and several control-flow forms.
- The Wasm repository’s tenant runtime with the website’s pinned Rust compiler passed 18/18, including actor mail delivery. This uses the same compiler as Play with a different host.
- The older Java Truffle build passed 13/18 and rejected the effect declaration on all five counters. It runs separately from the direct Java AOT tests. Its output must never be counted as native AOT evidence.

[Forge admission](forge-admission.txt) records input name, emission mode, status and diagnostic for the 14 inputs rejected by forge_scalar. The alternate oresforge compiler rejected those inputs before emitting arm64 assembly. Reproduce with `oresforge emit-actor-blocks-asm arm64 input.atto` for serial actors and `oresforge emit-call-asm arm64 input.atto` for the other printed-output examples. These are admission failures, never guest runs. The [static stdio check](forge-static.txt) also rejected all 14 with E_HOSTED_STDIO_PROFILE. Run `forge_scalar --hosted-static-stdio-v1 input.atto -o guest.cpp` in each input directory. That profile only supports literal output in its restricted program form.

Reproduce the extra checks with the same tools directory. The native runtime comes from the LLVM checkout. Build the CIL compiler separately from oresnet. Each Cargo command needs a fresh result directory and reports mismatches with a nonzero status.

```bash
runtime=../atto-source.llvm/src/main/cpp/oreslang/runtime
clang -c "$runtime/NativeStringRegion.c" -o "$QUIZ_TOOLS/region.o"
clang -O1 -pthread -I "$runtime/.." -I "$runtime/../.." -c "$runtime/NativeRecordRegion.c" -o "$QUIZ_TOOLS/record.o"
"$DOTNET_ROOT/dotnet" build ../atto-source.net/compiler/Atto.Cil.Compiler/Atto.Cil.Compiler.csproj -c Release -o "$QUIZ_TOOLS/cil"
for profile in hosted cil truffle; do
  mkdir "$QUIZ_TOOLS/$profile"
  cargo run --locked --manifest-path "$proof/Cargo.toml" -- "$QUIZ_TOOLS/$profile" "$profile" > "$QUIZ_TOOLS/$profile.tsv" || echo "Inspect $profile failures"
done
node "$proof/tenant.mjs" "$PWD/.." "$QUIZ_TOOLS/run"
```

The changed profile reruns the five counters on seven baseline paths and three supplemental paths. The other 13 inputs retained their earlier results after byte comparison. The tenant test verifies both compiler bytes and every input digest before execution. You can optionally supply a third argument naming a local Rust attoc for a separate single-source run. That test uses the CLI’s own emitted guest bytes.

## Isolated CLI rebuild

A fresh archive of atto-source.rs commit 8fe318297fadd35b149c09ce99db0ed2705f8f08 built with `CARGO_PROFILE_DEV_DEBUG=0 CARGO_INCREMENTAL=0 cargo build --locked --offline --bin attoc -j 2` on macOS arm64. Local attoc SHA-256 was `c7a411a04c8c5904ae935a957054970a01b04d047e3e8d920f809400a0eb902d`. Running tenant.mjs with this CLI produced a byte-for-byte match with tenant.txt for all 18 cases. The CLI emits state hooks for actors. The test adapter uses a fresh host state runtime per Wasm instance and requires successful completion of every runtime after mailbox drain. Play uses its own pinned compiler and existing guest admission rules.

## Hosted execution

[Hosted transcripts](hosted.tsv) compare each run to Play’s output in browser.txt. The exit column records the adapter status. For the four calculations the adapter reports the guest return value. For printed programs it requires a successful exit. The .NET runner also checks its host’s final return-value line before separating it from guest output.

| Execution path | Exact transcripts | Valid results |
| --- | ---: | ---: |
| Cranelift nominal objects with the native runtime | 18/18 | 18/18 |
| LLVM nominal IR compiled by Clang 22 with the native runtime | 18/18 | 18/18 |
| Java Truffle with the interpreter fallback on GraalVM 25 | 17/18 | 18/18 |
| .NET nominal C# emission with Roslyn and CoreCLR 10 | 17/18 | 18/18 |

The Java and .NET rows do not demonstrate native AOT. Java printed 4, 5, 9 in lab-7. A must print 4 before 5, while B can print 9 at any point. .NET printed 1, 6 in lab-6. Each actor receives one message, so either may print first. Both differences remain marked FAIL in the historical exact comparison. The current runner reports VALID_ORDER separately. The Rust tests independently check the recorded transcripts, including message counts and per-actor order.

The local LLVM executable had SHA-256 b6c8cc7483f9b99d26e16a1042a01fab3797cf3e39c0f9224dd84c5602f0a414 and Cranelift had e988c83e7e877add8346185ebd28a31274b3df1c43d897f8a127a6fb20ef53c9. Both link the LLVM repository’s native runtime for actors and use one carrier thread. Use a fresh runtime cache when changing that checkout. Build the native tools in guest.sh and the region objects above first. Then run from the website root.

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 25)
export LLVM_CLANG=/opt/homebrew/opt/llvm@22/bin/clang
mkdir "$QUIZ_TOOLS/jmain" "$QUIZ_TOOLS/nt"
git -C ../atto-source.java archive 19b783de215407fb327c13988ce1b9d0dea32b88 | tar -x -C "$QUIZ_TOOLS/jmain"
git -C ../atto-source.net archive c3c89bed49912361ac083fa02f4b9f3497439c18 | tar -x -C "$QUIZ_TOOLS/nt"
(cd "$QUIZ_TOOLS/jmain" && mvn -B -DskipTests compile dependency:build-classpath -Dmdep.outputFile="$QUIZ_TOOLS/jmain.cp")
(cd "$QUIZ_TOOLS/nt" && "$DOTNET_ROOT/dotnet" build runtime/Ores.Net.Runtime.Http -c Release -o "$QUIZ_TOOLS/nom-runtime" &&
 "$DOTNET_ROOT/dotnet" build compiler/Ores.Net.Compiler -c Release -o "$QUIZ_TOOLS/nom-compiler")
for profile in graphs java-main net-nominal; do
  mkdir "$QUIZ_TOOLS/$profile"
  cargo run --locked --manifest-path "$proof/Cargo.toml" -- "$QUIZ_TOOLS/$profile" "$profile" > "$QUIZ_TOOLS/$profile.tsv" || echo "Inspect $profile transcript differences"
done
cargo test --locked --manifest-path "$proof/Cargo.toml"
```
