#!/usr/bin/env bash
# Usage: bash schedule-native.sh JAVA_ROOT CASE_OUTPUT
set -euo pipefail
java_root=$(cd "$1" && pwd -P)
cd "$2"
case "$(uname -s)" in Linux) ext=so;; Darwin) ext=dylib;; *) exit 1;; esac
mkdir native-schedule
for count in 1 2 4 8; do
  for case_dir in compiled/*; do
    compgen -G "$case_dir/Actor_*.java" >/dev/null || continue
    name=$(basename "$case_dir")
    file="native-schedule/$name-$count"
    status=0
    ./quiz-aot -Dores.thread.native.path="$java_root/target/native/liboresthread.$ext" \
        -Dores.runtime.actor.max-carriers="$count" -Dores.runtime.actor.shared.parallelism="$count" \
        "$name" >"$file.out" 2>"$file.err" || status=$?
    printf '%s\t%s\t%s\t%s\n' "$name" "$count" "$status" "$(paste -sd ',' "$file.out")"
  done
done
