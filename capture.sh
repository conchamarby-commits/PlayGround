#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL to capture.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory.}"
RUNTIME_DIR="${RUNTIME_DIR:-$PROJECT_DIR/.omgithub}"

run_timed() {
  /usr/bin/time -p "$@"
}

case "$CAPTURE_URL" in
  http://*|https://*) ;;
  *) echo "CAPTURE_URL must be an absolute http(s) URL." >&2; exit 1 ;;
esac
run_timed mkdir -p "$CAPTURE_DIR"
capture_dir="$(run_timed realpath "$CAPTURE_DIR")"
case "$capture_dir/" in
  "$PROJECT_DIR/"|"$PROJECT_DIR"/*) echo "CAPTURE_DIR must be outside the project source tree." >&2; exit 1 ;;
esac
capture_script="$RUNTIME_DIR/scripts/default-capture.mjs"
[[ -f "$capture_script" ]] || { echo "Capture runtime not found: $capture_script" >&2; exit 1; }

export CAPTURE_URL CAPTURE_DIR="$capture_dir" CAPTURE_STRICT=1
run_timed node "$capture_script"
