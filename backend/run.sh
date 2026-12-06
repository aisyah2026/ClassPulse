#!/usr/bin/env bash
# Local backend runner — compiles and starts ClassPulse without needing Maven.
# Usage: ./run.sh [port]   (default port 8080)
set -euo pipefail
cd "$(dirname "$0")"

GSON_VERSION=2.11.0
GSON_JAR="target/lib/gson-${GSON_VERSION}.jar"
mkdir -p target/classes target/lib

if [ ! -f "$GSON_JAR" ]; then
  echo "Downloading Gson ${GSON_VERSION}..."
  curl -fsSL -o "$GSON_JAR" \
    "https://repo1.maven.org/maven2/com/google/code/gson/gson/${GSON_VERSION}/gson-${GSON_VERSION}.jar"
fi

echo "Compiling backend..."
javac --release 17 -cp "$GSON_JAR" -d target/classes $(find src -name '*.java')

# Load gitignored local config if present (AI_API_KEY etc.).
if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

exec java -cp "target/classes:$GSON_JAR" server.ClassPulseApiServer "${1:-8080}"
