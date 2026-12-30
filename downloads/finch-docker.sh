#!/usr/bin/env bash
# finch-docker — run Finch IDE projects or IDEs inside Docker containers
# Shares the host folder at /workspace so multiple Finch IDEs see the same live files.
set -euo pipefail

REPO="finch-devsoft/finch-code"
DOCKER_BIN="${DOCKER_BIN:-docker}"
SUDO=""
if ! $DOCKER_BIN info >/dev/null 2>&1; then
  if command -v sudo >/dev/null 2>&1; then SUDO="sudo"; fi
fi
run_docker() { if [ -n "$SUDO" ]; then $SUDO $DOCKER_BIN "$@"; else $DOCKER_BIN "$@"; fi; }

image_for_ide() {
  case "$1" in
    finch-script) echo "node:22-slim" ;;
    finch-pyde) echo "python:3.12-slim" ;;
    finch-rustygo) echo "rust:slim" ;; # go variant supported via env FINCH_DOCKER_IMAGE=golang:1.23
    finch-cmonster) echo "gcc:14" ;;
    finch-cup-of-java) echo "eclipse-temurin:21-jdk" ;;
    finch-database) echo "postgres:16" ;;
    finch-webby) echo "nginx:alpine" ;;
    finch-shell) echo "ubuntu:24.04" ;;
    finch-docker|finch-docker-ide) echo "docker:27-cli" ;;
    finch-php) echo "php:8.3-cli" ;;
    finch-etcetera) echo "ruby:3.3-slim" ;;
    *) echo "ubuntu:24.04" ;;
  esac
}

cmd="${1:-help}"
shift || true

case "$cmd" in
  help|-h|--help)
    cat << 'EOF'
finch-docker — Docker integration for all Finch IDEs

Commands:
  run-project <ide-slug> [folder] [image]  Start/attach a dev container with [folder] mounted at /workspace
  exec <ide-slug> <command...>             Run a command inside that IDE's dev container
  shell <ide-slug>                         Open an interactive shell inside the container
  ps                                       List running Finch containers
  stop <ide-slug>                          Stop and remove the dev container
  logs <ide-slug>                          Show container logs
  compose-up [folder]                      Run `docker compose up -d` in a folder
  ide-gui <ide-slug> [folder]              Run a Finch IDE GUI inside Docker (Linux X11 / macOS XQuartz)
  version                                  Show Docker version info
EOF
    ;;
  version)
    run_docker version
    ;;
  ps)
    run_docker ps --filter "name=finch-ide-" --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"
    ;;
  run-project)
    SLUG="${1:-finch-code}"; shift || true
    FOLDER="${1:-.}"; [ $# -gt 0 ] && shift || true
    FOLDER="$(cd "$FOLDER" 2>/dev/null && pwd || echo "$FOLDER")"
    IMG="${1:-${FINCH_DOCKER_IMAGE:-$(image_for_ide "$SLUG")}}"
    CNAME="finch-ide-${SLUG}"
    run_docker pull "$IMG"
    # Pull a second common image if Rustygo user asks via FINCH_DOCKER_IMAGE
    if run_docker ps --format '{{.Names}}' | grep -qx "$CNAME"; then
      echo "Container $CNAME is already running (folder mounted at /workspace)."
    else
      run_docker rm -f "$CNAME" >/dev/null 2>&1 || true
      run_docker run -d --name "$CNAME" --hostname "finch-${SLUG}" \
        -v "$FOLDER:/workspace" -w /workspace \
        -p 127.0.0.1:3000:3000 -p 127.0.0.1:8000:8000 -p 127.0.0.1:8080:8080 -p 127.0.0.1:5432:5432 \
        "$IMG" sh -c "sleep infinity" >/dev/null || run_docker run -d --name "$CNAME" -v "$FOLDER:/workspace" -w /workspace "$IMG" tail -f /dev/null >/dev/null
      echo "Started $CNAME ($IMG) with $FOLDER mounted at /workspace"
    fi
    echo "Run commands in it:  finch-docker exec $SLUG <cmd>"
    echo "Open a shell:        finch-docker shell $SLUG"
    ;;
  exec)
    SLUG="${1:-finch-code}"; shift || true
    CNAME="finch-ide-${SLUG}"
    if ! run_docker ps --format '{{.Names}}' | grep -qx "$CNAME"; then
      echo "Container $CNAME is not running. Start it first with: finch-docker run-project $SLUG"
      exit 1
    fi
    if [ $# -gt 0 ]; then
      run_docker exec -w /workspace "$CNAME" sh -lc "$*"
    else
      run_docker exec -it -w /workspace "$CNAME" sh -lc "${SHELL:-sh} -l"
    fi
    ;;
  shell)
    SLUG="${1:-finch-code}"
    CNAME="finch-ide-${SLUG}"
    if ! run_docker ps --format '{{.Names}}' | grep -qx "$CNAME"; then
      finch-docker run-project "$SLUG" "${PWD}"
    fi
    run_docker exec -it -w /workspace "$CNAME" sh -lc 'exec bash 2>/dev/null || exec sh'
    ;;
  stop)
    SLUG="${1:-finch-code}"
    run_docker rm -f "finch-ide-${SLUG}" 2>/dev/null || true
    echo "Stopped finch-ide-${SLUG}."
    ;;
  logs)
    SLUG="${1:-finch-code}"
    run_docker logs --tail 200 "finch-ide-${SLUG}"
    ;;
  compose-up)
    FOLDER="${1:-.}"
    (cd "$FOLDER" && run_docker compose up -d)
    ;;
  ide-gui)
    SLUG="${1:-finch-code}"; [ $# -gt 0 ] && shift || true
    FOLDER="${1:-${PWD}}"; [ $# -gt 0 ] && shift || true
    FOLDER="$(cd "$FOLDER" 2>/dev/null && pwd || echo "$FOLDER")"
    # Only linux GUI containers have native X11 support (arm64/x64 matching host)
    ARCH="$(uname -m)"
    case "$ARCH" in x86_64) ARCH=x64 ;; aarch64) ARCH=arm64 ;; esac
    DOCKERFILE_URL="https://raw.githubusercontent.com/$REPO/main/docker/ide.Dockerfile"
    TMPD="$(mktemp -d)"
    trap 'rm -rf "$TMPD"' EXIT
    curl -fsSL "$DOCKERFILE_URL" -o "$TMPD/Dockerfile"
    echo "Building Finch IDE container image for $SLUG ($ARCH)..."
    run_docker build --build-arg IDE_SLUG="$SLUG" --build-arg IDE_ARCH="$ARCH" -t "finch-ide-gui:$SLUG" "$TMPD"
    FLAGS=(--rm -it --name "finch-gui-$SLUG-$$" -v "$FOLDER:/workspace" -w /workspace -e HOME=/tmp/finch-home)
    if [ "$(uname -s)" = "Linux" ]; then
      FLAGS+=(-e "DISPLAY=${DISPLAY:-:0}" -v /tmp/.X11-unix:/tmp/.X11-unix)
    else
      echo "Note: GUI in Docker on macOS requires XQuartz (DISPLAY set to XQuartz TCP socket)."
      FLAGS+=(-e "DISPLAY=${DISPLAY:-host.docker.internal:0}")
    fi
    run_docker run "${FLAGS[@]}" "finch-ide-gui:$SLUG"
    ;;
  *)
    echo "Unknown command: $cmd"
    exit 1
    ;;
esac
