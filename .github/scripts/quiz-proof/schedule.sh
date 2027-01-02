#!/usr/bin/env bash
# Use java-aot.sh first. $1 is the Java checkout, $2 is the java-aot.sh output.
set -euo pipefail
java_root=$(cd "$1" && pwd -P)
cd "$2"
mkdir schedule
runtime="$java_root/target/classes"
for entry in compiled/*; do runtime="$runtime:$entry"; done
for count in 1 2 4 8; do
  for case_dir in compiled/*; do
    compgen -G "$case_dir/Actor_*.java" >/dev/null || continue
    name=$(basename "$case_dir")
    file="schedule/$name-$count"
    status=0
    java -XX:ActiveProcessorCount=2 -Xmx500m --enable-native-access=ALL-UNNAMED \
        -Djava.library.path="$java_root/target/native" \
        -Dores.runtime.actor.max-carriers="$count" -Dores.runtime.actor.shared.parallelism="$count" \
        -cp ".:$runtime" QuizBundle "$name" >"$file.out" 2>"$file.err" || status=$?
    printf '%s\t%s\t%s\t%s\n' "$name" "$count" "$status" "$(paste -sd ',' "$file.out")"
  done
done
