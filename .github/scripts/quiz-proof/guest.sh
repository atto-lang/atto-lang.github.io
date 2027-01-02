#!/usr/bin/env bash
set -eu
root=$2
tools=$3
case "$1" in
rs)
  "$root/atto-source.rs/target/debug/attoc" input.atto -o guest.wasm
  node -e 'const m=new WebAssembly.Module(require("fs").readFileSync("guest.wasm"));
    const guest=new WebAssembly.Instance(m,{atto:{print_i64:n=>process.stdout.write(String(n)),print_newline:()=>console.log(),
      print_str:(ptr,len)=>process.stdout.write(Buffer.from(guest.exports.memory.buffer,ptr,len))}});
    const value=guest.exports.main();
    if(guest.exports.panic_code.value!=0)process.exit(1);
    if(!WebAssembly.Module.imports(m).length)console.log(String(value));'
  ;;
wasm)
  test -s guest.wasm || { echo "No Rust artifact to execute" >&2; exit 66; }
  node "$root/atto-source.wasm/scripts/run-bounded-pure-scalar-guest.mjs" <guest.wasm >host.json
  node -e 'console.log(require("./host.json").value)'
  ;;
cranelift)
  "$root/atto-source.cranelift/target/debug/attoc-cranelift" run input.atto
  ;;
llvm)
  "$root/atto-source.llvm/target/debug/atto-llvm" input.atto -o guest.ll --emit-llvm
  clang guest.ll -o llvm-guest
  result=0
  ./llvm-guest || result=$?
  if [[ "$4" == return ]]; then echo "$result"; else exit "$result"; fi
  ;;
net)
  "$root/atto-source.net/compiler/Ores.Net.Compiler/bin/Debug/net10.0/oresnet" compile-structured input.atto --out "$PWD/OresGenerated.dll" >&2
  result=0
  "$root/atto-source.net/verification/GuestMain/bin/Debug/net10.0/GuestMain" "$PWD/OresGenerated.dll" || result=$?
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
