#!/usr/bin/env bash
set -eu
root=$2
tools=$3
case "$1" in
rs)
  "$root/atto-source.rs/target/debug/attoc" input.atto -o guest.wasm
  node "$(dirname "$0")/run-wasm.mjs" "$root" "$4"
  ;;
wasm)
  test -s guest.wasm || { echo "No Rust artifact to execute" >&2; exit 66; }
  node "$root/atto-source.wasm/scripts/run-bounded-pure-scalar-guest.mjs" <guest.wasm >host.json
  node -e 'console.log(require("./host.json").value)'
  ;;
llvm-[1248]|cranelift-[1248])
  "./${1%-*}-graph/native-cli" --carriers "${1##*-}" --
  ;;
net-native)
  "$tools/native-net/Quiz" "$(basename "$PWD")"
  ;;
forge-hosted)
  forge="${FORGE_SOURCE:-$root/atto-source.forge}"
  if grep -q '^define serial actor ' input.atto; then
    mode=--hosted-serial-actor-v1
  else
    mode=--hosted-expression-stdio-v1
  fi
  "$tools/forge/forge_scalar" "$mode" input.atto -o guest.cpp
  c++ -std=c++20 -pthread -I "$forge" -I "$forge/include" guest.cpp "$forge/runtime/HostedStdout.cpp" "$tools/forge/liboresforge_scalar_actor.a" -o forge-guest
  result=0
  ./forge-guest || result=$?
  if [[ "$4" == return ]]; then echo "$result"; else exit "$result"; fi
  ;;
cranelift-graph|llvm-graph)
  if [[ "$1" == llvm-graph ]]; then
    "$root/atto-source.llvm/nominal-compiler/target/debug/atto-llvm" --emit-nominal-llvm-v1 input.atto -o program.ll
    "${LLVM_CLANG:-clang}" -O1 -c program.ll -o "$1.o"
  else
    "$root/atto-source.cranelift/target/debug/attoc-cranelift" emit-hosted-nominal-object-v1 input.atto > "$1.o"
  fi
  if grep -q '^define serial actor ' input.atto; then
    ATTO_RUNTIME_OBJECTS="$tools/native-cache" bash "$root/atto-source.llvm/scripts/build-native-source-cli.sh" "$1.o" "$1" >&2
    "./$1/native-cli" --carriers 1 --
  else
    "${CLANG:-clang}" -O1 -pthread "$(dirname "$0")/nominal.c" "$1.o" "$tools/record.o" "$tools/region.o" -o "$1-guest"
    "./$1-guest" "$4"
  fi
  ;;
cranelift)
  "$root/atto-source.cranelift/target/debug/attoc-cranelift" run input.atto
  ;;
llvm-hosted)
  "$root/atto-source.llvm/build/oreslang-llvmc" input.atto > hosted.ll
  clang -w -O2 hosted.ll "$tools/region.o" -o hosted-guest
  result=0
  ./hosted-guest || result=$?
  if [[ "$4" == return ]]; then echo "$result"; else exit "$result"; fi
  ;;
llvm)
  "$root/atto-source.llvm/target/debug/atto-llvm" input.atto -o guest.ll --emit-llvm
  clang guest.ll -o llvm-guest
  result=0
  ./llvm-guest || result=$?
  if [[ "$4" == return ]]; then echo "$result"; else exit "$result"; fi
  ;;
cil)
  DOTNET_ROLL_FORWARD=Major "$DOTNET_ROOT/dotnet" "$tools/cil/Atto.Cil.Compiler.dll" input.atto "$PWD/AttoGuest.dll" --allow-stdio >&2
  result=0
  "$root/atto-source.net/verification/GuestMain/bin/Debug/net10.0/GuestMain" "$PWD/AttoGuest.dll" || result=$?
  if [[ "$4" == return ]]; then echo "$result"; else exit "$result"; fi
  ;;
net)
  "$root/atto-source.net/compiler/Ores.Net.Compiler/bin/Debug/net10.0/oresnet" compile-structured input.atto --out "$PWD/OresGenerated.dll" >&2
  result=0
  "$root/atto-source.net/verification/GuestMain/bin/Debug/net10.0/GuestMain" "$PWD/OresGenerated.dll" || result=$?
  if [[ "$4" == return ]]; then echo "$result"; else exit "$result"; fi
  ;;
net-nominal)
  DOTNET="$DOTNET_ROOT/dotnet" bash "$tools/nt/scripts/compile-shared-program.sh" "$tools/nom-compiler" "$tools/nom-runtime" "$PWD/input.atto" "$PWD/guest" >&2
  result=0
  ./guest >program.out || result=$?
  # This host appends main's return value after the program's own output.
  test "$(tail -1 program.out)" = "$result"
  if [[ "$4" == return ]]; then
    cat program.out
  else
    test "$result" = 0
    sed '$d' program.out
  fi
  ;;
java-main)
  result=0
  "${JAVA_HOME}/bin/java" -XX:ActiveProcessorCount=2 -XX:+UnlockExperimentalVMOptions -XX:+EnableJVMCI --sun-misc-unsafe-memory-access=allow --enable-native-access=ALL-UNNAMED \
    -Djava.library.path="$tools/jmain/target/native" -cp "$tools/jmain/target/classes:$(cat "$tools/jmain.cp")" dev.atto.lang.launcher.AttoMain input.atto || result=$?
  if [[ "$4" == return ]]; then echo "$result"; else exit "$result"; fi
  ;;
truffle)
  result=0
  java -XX:+UnlockExperimentalVMOptions -XX:+EnableJVMCI --sun-misc-unsafe-memory-access=allow --enable-native-access=ALL-UNNAMED \
    -cp "$root/atto-source.java/target/classes:$(cat "$tools/java.cp")" dev.atto.lang.launcher.AttoMain input.atto || result=$?
  if [[ "$4" == return ]]; then echo "$result"; else exit "$result"; fi
  ;;
java)
  java -cp "$tools/classes:$root/atto-source.java/target/classes:$(cat "$tools/java.cp")" Emit input.atto > guest.c
  clang guest.c "$tools/host.c" -o java-guest
  ./java-guest
  ;;
forge)
  "$tools/forge/forge_scalar" input.atto -o guest.cpp
  c++ -std=c++20 -I "$root/atto-source.forge/include" guest.cpp -o forge-guest
  ./forge-guest
  ;;
*) exit 64;;
esac
