#!/bin/sh
set -eu
out=plugins/compact-mode/build/native
mkdir -p "$out"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
android="$ANDROID_HOME/platforms/android-36/android.jar"
"$JAVA_HOME/bin/javac" --release 8 -cp "$android:$KOTLIN_JAR:$XPOSED_JAR" -d "$work" native/api/*.java native/src/*.java
"$JAVA_HOME/bin/java" -cp "$ANDROID_HOME/build-tools/36.0.0/lib/d8.jar" com.android.tools.r8.D8 \
    --lib "$android" --classpath "$KOTLIN_JAR" --classpath "$XPOSED_JAR" --classpath "$work" \
    --min-api 24 --output "$out/plugin.jar" "$work"/smallbottle/compact/*.class
