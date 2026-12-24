#!/usr/bin/env bash
# Start or stop one local vision model server for scripts/visual/review.py.
#
#   scripts/visual/serve.sh start|stop qwen2.5-vl-3b   mlx_vlm, needs about 6 GB, port 8131
#   scripts/visual/serve.sh start|stop qwen3.5-9b      mlx_vlm, needs about 14 GB, port 8133
#   scripts/visual/serve.sh start|stop gemma-4-31b     llama-server, needs about 40 GB, port 8132
#
# Servers listen on 127.0.0.1 only, one at a time. PID files and logs are in .cache/visual/.
# Nothing is downloaded: the models must already be on disk. qwen3.5-9b is
# mlx-community/Qwen3.5-9B-6bit in .cache/visual/models/Qwen3.5-9B-6bit.
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
run_dir="$root/.cache/visual/run"
log_dir="$root/.cache/visual/logs"
reserve_gb=12        # memory that must stay free after the model loads
start_timeout=600    # seconds

die() { echo "serve.sh: $*" >&2; exit 1; }

mlx_command() {  # port, model: run-only use of an existing environment, never installed into
  binary="${MLX_VLM_VENV:-$HOME/.local/share/albl/omlx/venv}/bin/python"
  # max-pixels caps one image at about 2000 tokens.
  command=("$binary" -I -B -m mlx_vlm.server --host 127.0.0.1 --port "$1"
           --model "$2" --max-num-seqs 4 --max-pixels 2097152)
  ready='"model_ready": *true'
}

configure() {
  case "$name" in
    qwen2.5-vl-3b)
      port=8131
      need_gb=6
      model_id=mlx-community/Qwen2.5-VL-3B-Instruct-4bit
      mlx_command "$port" "$model_id"
      ;;
    qwen3.5-9b)
      port=8133
      need_gb=14
      # mlx_vlm loads whatever the request names, so requests must repeat this path.
      model_id="$root/.cache/visual/models/Qwen3.5-9B-6bit"
      [[ -f "$model_id/config.json" ]] || [[ $action == stop ]] || die "missing $model_id"
      mlx_command "$port" "$model_id"
      ;;
    gemma-4-31b)
      port=8132
      need_gb=40
      model_id=gemma-4-31b-it
      local weights="$HOME/.lmstudio/models/lmstudio-community/gemma-4-31B-it-GGUF"
      binary="$HOME/.local/share/albl/runtime/llama-b12992/llama-server"
      # Three slots of 8k tokens. A Gemma image must fit in one ubatch.
      command=("$binary" --offline -m "$weights/gemma-4-31B-it-Q8_0.gguf"
               --mmproj "$weights/mmproj-gemma-4-31B-it-BF16.gguf" --alias "$model_id"
               --host 127.0.0.1 --port "$port" --parallel 3 --ctx-size 24576
               --n-gpu-layers all --flash-attn on --batch-size 2048 --ubatch-size 2048
               --image-min-tokens 560 --image-max-tokens 1120 --reasoning off
               --cache-ram 0 --no-webui)
      ready='"status": *"ok"'
      ;;
    *) die "unknown model '$name' (qwen2.5-vl-3b, qwen3.5-9b or gemma-4-31b)" ;;
  esac
  pid_file="$run_dir/$name.pid"
  log_file="$log_dir/$name.log"
}

is_model_server() {  # PID, text its command line must contain
  ps -o command= -p "$1" 2>/dev/null | grep -Eq -- "$2"
}

free_gb() {
  local percent
  percent=$(memory_pressure -Q | awk -F': ' '/free percentage/ {sub("%", "", $2); print $2}')
  echo $(( $(sysctl -n hw.memsize) / 1073741824 * percent / 100 ))
}

check_room() {
  local other free
  for other in "$run_dir"/*.pid; do
    [[ -e "$other" ]] || continue
    if is_model_server "$(cat "$other")" 'mlx_vlm|llama-server'; then
      die "$(basename "$other" .pid) is still running; stop it first"
    fi
  done
  if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
    die "port $port is already in use"
  fi
  [[ -x "$binary" ]] || die "missing $binary"
  # Two large models never run at once, whoever started the other one.
  if (( need_gb >= 20 )) && ps -axo rss=,command= |
    awk '$1 > 20971520 && /omlx-server|llama-server|mlx_vlm|mlx_lm/ {found = 1} END {exit !found}'; then
    die "another model server is holding more than 20 GB; not starting a second large model"
  fi
  free=$(free_gb)
  (( free >= need_gb + reserve_gb )) ||
    die "$name needs about $need_gb GB plus $reserve_gb GB spare; only $free GB is free"
}

start() {
  mkdir -p "$run_dir" "$log_dir"
  check_room
  HF_HUB_OFFLINE=1 nohup "${command[@]}" \
    >"$log_file" 2>&1 </dev/null &
  local pid=$! waited
  echo "$pid" >"$pid_file"
  for (( waited = 0; waited < start_timeout; waited += 2 )); do
    if ! kill -0 "$pid" 2>/dev/null; then
      tail -20 "$log_file" >&2
      rm -f "$pid_file"
      die "$name exited while loading (log: $log_file)"
    fi
    if curl -s --noproxy '*' --max-time 5 "http://127.0.0.1:$port/health" | grep -Eq "$ready"; then
      echo "ready name=$name base_url=http://127.0.0.1:$port model=$model_id pid=$pid"
      return 0
    fi
    sleep 2
  done
  stop
  die "$name was not ready after ${start_timeout}s (log: $log_file)"
}

stop() {
  if [[ ! -f "$pid_file" ]]; then
    echo "$name is not running (no PID file)"
    return 0
  fi
  local pid
  pid=$(cat "$pid_file")
  # A reused PID belongs to someone else: only signal the server this script started.
  if ! is_model_server "$pid" "--port $port( |$)"; then
    echo "$name is not running (stale PID $pid)"
    rm -f "$pid_file"
    return 0
  fi
  kill "$pid"
  for _ in $(seq 1 30); do
    kill -0 "$pid" 2>/dev/null || break
    sleep 1
  done
  if kill -0 "$pid" 2>/dev/null; then
    kill -9 "$pid"
  fi
  rm -f "$pid_file"
  echo "stopped $name (PID $pid)"
}

[[ $# -eq 2 && ( $1 == start || $1 == stop ) ]] || die "usage: serve.sh start|stop <name>"
action="$1"
name="$2"
configure
"$action"
