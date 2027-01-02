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
cranelift-hosted)
  "$root/atto-source.cranelift/target/debug/attoc-cranelift" emit-hosted-nominal-object-v1 input.atto > nominal.o
  clang -O1 "$(dirname "$0")/nominal.c" nominal.o "$tools/record.o" "$tools/region.o" -o nominal-guest
  ./nominal-guest "$4"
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
