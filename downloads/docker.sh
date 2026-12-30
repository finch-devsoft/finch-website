#!/usr/bin/env bash
# Finch Code — Cross-platform Docker setup script (docker.sh)
# Download & run:
#   curl -fsSL https://raw.githubusercontent.com/finch-devsoft/finch-code/main/docker.sh | bash
#   curl -fsSL https://finchcode.surge.sh/docker.sh | bash
# On Windows: run in Git Bash / WSL, or use PowerShell: windows-dl/docker.ps1
#
# What it does:
#   1. Installs Docker Engine/Desktop + CLI + Buildx + Compose plugin + git/curl deps
#   2. Starts Docker daemon and adds your user to the docker group (Linux)
#   3. Installs the `finch-docker` helper so you can run any Finch IDE project or IDE inside Docker
#      with live shared folders (works alongside Finch Script, Pyde, Rustygo, Code IDE, etc.)
#
# Options:
#   --yes, -y        non-interactive (pass -y to apt/brew where applicable)
#   --verify         also run `docker run --rm hello-world` after install
#   --check          only check current Docker status (no install)
#   --help, -h       show this help

set -euo pipefail

ASSUME_YES=0
DO_VERIFY=0
CHECK_ONLY=0
for arg in "$@"; do
  case "$arg" in
    --yes|-y) ASSUME_YES=1 ;;
    --verify) DO_VERIFY=1 ;;
    --check) CHECK_ONLY=1 ;;
    --help|-h)
      sed -n '2,22p' "$0" 2>/dev/null || true
      exit 0 ;;
  esac
done

say()  { printf "\033[1;38;5;208m[finch-docker]\033[0m %s\n" "$*"; }
ok()   { printf "\033[1;32m[finch-docker]\033[0m %s\n" "$*"; }
warn() { printf "\033[1;33m[finch-docker]\033[0m %s\n" "$*"; }
err()  { printf "\033[1;31m[finch-docker]\033[0m %s\n" "$*" >&2; }

SUDO=""
if [ "$(id -u 2>/dev/null || echo 1)" -ne 0 ]; then
  if command -v sudo >/dev/null 2>&1; then SUDO="sudo"; fi
fi

sudo_run() {
  if [ -n "$SUDO" ]; then
    $SUDO "$@"
  else
    "$@"
  fi
}

has_docker() { command -v docker >/dev/null 2>&1; }
docker_running() { docker info >/dev/null 2>&1; }

OS_RAW="$(uname -s 2>/dev/null || echo unknown)"
ARCH_RAW="$(uname -m 2>/dev/null || echo unknown)"
OS_KIND="unknown"
case "$OS_RAW" in
  Linux*) OS_KIND="linux" ;;
  Darwin*) OS_KIND="macos" ;;
  MINGW*|MSYS*|CYGWIN*) OS_KIND="windows-bash" ;;
esac

if [ "$CHECK_ONLY" -eq 1 ]; then
  say "OS: $OS_RAW ($ARCH_RAW) — kind: $OS_KIND"
  if has_docker; then
    docker --version || true
    docker compose version 2>/dev/null || true
    if docker_running; then ok "Docker daemon is running."; else warn "Docker CLI installed, but daemon is NOT running (or permission denied)."; fi
  else
    warn "Docker is not installed."
  fi
  exit 0
fi

install_linux_deps() {
  if command -v apt-get >/dev/null 2>&1; then
    sudo_run apt-get update -y
    DEBIAN_FRONTEND=noninteractive sudo_run apt-get install -y ca-certificates curl gnupg git lsb-release
  elif command -v dnf >/dev/null 2>&1; then
    # Note: Red Hat distros are unsupported for Finch IDEs, but Docker itself works there for containers.
    sudo_run dnf install -y dnf-plugins-core ca-certificates curl git
  elif command -v yum >/dev/null 2>&1; then
    sudo_run yum install -y yum-utils ca-certificates curl git
  elif command -v pacman >/dev/null 2>&1; then
    sudo_run pacman -Sy --noconfirm ca-certificates curl git
  elif command -v zypper >/dev/null 2>&1; then
    sudo_run zypper --non-interactive install ca-certificates curl git
  fi
}

install_linux_docker_apt() {
  . /etc/os-release
  local distro_id="${ID:-ubuntu}"
  case "$distro_id" in
    ubuntu|debian|linuxmint|pop|elementary|zorin|kali|raspbian)
      ;;
    *)
      case "${ID_LIKE:-}" in
        *ubuntu*|*debian*) ;;
        *) distro_id="ubuntu" ;;
      esac ;;
  esac
  sudo_run install -m 0755 -d /etc/apt/keyrings
  local url_codename="https://download.docker.com/linux/${distro_id}"
  # Fallbacks for derivatives like Linux Mint / Pop!_OS
  if ! curl -fsSL "$url_codename/gpg" | sudo_run gpg --dearmor --yes -o /etc/apt/keyrings/docker.gpg 2>/dev/null; then
    if grep -qi ubuntu /etc/os-release; then
      url_codename="https://download.docker.com/linux/ubuntu"
    else
      url_codename="https://download.docker.com/linux/debian"
    fi
    curl -fsSL "$url_codename/gpg" | sudo_run gpg --dearmor --yes -o /etc/apt/keyrings/docker.gpg
  fi
  sudo_run chmod a+r /etc/apt/keyrings/docker.gpg
  local codename="${VERSION_CODENAME:-$(lsb_release -cs 2>/dev/null || echo jammy)}"
  local arch
  arch="$(dpkg --print-architecture)"
  echo "deb [arch=$arch signed-by=/etc/apt/keyrings/docker.gpg] $url_codename $codename stable" | sudo_run tee /etc/apt/sources.list.d/docker.list >/dev/null
  sudo_run apt-get update -y
  DEBIAN_FRONTEND=noninteractive sudo_run apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
}

install_finch_docker_helper() {
  local bin_dir="${FINCH_BIN_DIR:-$HOME/.local/bin}"
  mkdir -p "$bin_dir"
  local repo_raw="https://raw.githubusercontent.com/finch-devsoft/finch-code/main"
  if curl -fsSL "$repo_raw/scripts/finch-docker.sh" -o "$bin_dir/finch-docker" 2>/dev/null; then
    chmod +x "$bin_dir/finch-docker"
    ln -sf "$bin_dir/finch-docker" "$bin_dir/finch-container" 2>/dev/null || true
    ok "Installed 'finch-docker' helper to $bin_dir/finch-docker"
  else
    warn "Could not download finch-docker helper (offline?) — Docker itself is still installed."
  fi
  if ! echo ":$PATH:" | grep -q ":$bin_dir:"; then
    warn "Add $bin_dir to your PATH: export PATH=\"$bin_dir:\$PATH\""
  fi
}

if [ "$OS_KIND" = "linux" ]; then
  say "Setting up Docker on Linux ($ARCH_RAW)..."
  install_linux_deps

  if [ -f /etc/os-release ]; then
    . /etc/os-release
    case "${ID:-}" in
      rhel|fedora|centos|rocky|almalinux|redhat|ol|amzn)
        warn "Note: Red Hat-based distros are NOT supported for Finch IDEs. Docker will still be installed for running containers/dev environments." ;;
    esac
  fi

  if command -v apt-get >/dev/null 2>&1; then
    install_linux_docker_apt
  elif command -v dnf >/dev/null 2>&1; then
    . /etc/os-release
    local_url="https://download.docker.com/linux/centos/docker-ce.repo"
    [ "${ID:-}" = "fedora" ] && local_url="https://download.docker.com/linux/fedora/docker-ce.repo"
    sudo_run dnf config-manager --add-repo "$local_url" || sudo_run dnf config-manager --add-repo "$local_url" --save
    sudo_run dnf install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin || warn "dnf Docker package install failed (check repo)."
  elif command -v pacman >/dev/null 2>&1; then
    sudo_run pacman -Sy --noconfirm docker docker-compose
  elif command -v zypper >/dev/null 2>&1; then
    sudo_run zypper --non-interactive install docker docker-compose
  else
    say "Using official convenience script fallback..."
    curl -fsSL https://get.docker.com -o /tmp/get-docker.sh
    sudo_run sh /tmp/get-docker.sh
    rm -f /tmp/get-docker.sh
  fi

  # Start daemon
  if command -v systemctl >/dev/null 2>&1; then
    sudo_run systemctl enable --now docker 2>/dev/null || sudo_run systemctl start docker 2>/dev/null || true
    sudo_run systemctl enable --now containerd 2>/dev/null || true
  elif command -v service >/dev/null 2>&1; then
    sudo_run service docker start 2>/dev/null || true
  fi

  # Docker group permission
  if command -v getent >/dev/null 2>&1 && getent group docker >/dev/null 2>&1; then
    : # group exists
  elif [ -n "$SUDO" ]; then
    sudo_run groupadd docker 2>/dev/null || true
  fi
  if [ -n "${USER:-}" ] && [ -n "$SUDO" ]; then
    sudo_run usermod -aG docker "$USER" 2>/dev/null || true
    warn "Added '$USER' to the 'docker' group. Log out/in (or run 'newgrp docker') for passwordless docker."
  fi
  # Make current script able to run docker via sudo if group not active yet
  if ! docker_running && [ -n "$SUDO" ]; then
    warn "Using sudo for docker verification in this session."
    sudo_run docker version || true
  fi

elif [ "$OS_KIND" = "macos" ]; then
  say "Setting up Docker on macOS..."
  if ! command -v brew >/dev/null 2>&1; then
    say "Installing Homebrew (required for Docker Desktop / Colima install)..."
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    eval "$(/opt/homebrew/bin/brew shellenv 2>/dev/null || /usr/local/bin/brew shellenv 2>/dev/null || true)"
  fi
  if has_docker; then
    ok "Docker CLI already present."
  else
    # Install Docker Desktop via Homebrew cask (free for personal use / small business; Docker Desktop terms apply)
    if [ "$ASSUME_YES" -eq 1 ]; then
      NONINTERACTIVE=1 brew install --cask docker
    else
      brew install --cask docker
    fi
    # Also install colima as lightweight alternative if Docker Desktop fails to launch
  fi
  if [ -d "/Applications/Docker.app" ]; then
    say "Starting Docker Desktop..."
    open -a Docker 2>/dev/null || true
    say "Waiting for Docker daemon to come up (up to 120s)..."
    for _ in $(seq 1 60); do
      docker_running && break
      sleep 2
    done
  fi

elif [ "$OS_KIND" = "windows-bash" ]; then
  say "Setting up Docker on Windows (via Git Bash / MSYS)..."
  if command -v winget.exe >/dev/null 2>&1 || command -v winget >/dev/null 2>&1; then
    WINGET="$(command -v winget.exe || command -v winget)"
    "$WINGET" install -e --id Docker.DockerDesktop --accept-package-agreements --accept-source-agreements || warn "winget Docker Desktop install returned non-zero (may already be installed)."
  else
    err "winget not found. Download Docker Desktop manually: https://www.docker.com/products/docker-desktop/"
    exit 1
  fi
  say "Launch Docker Desktop from Start Menu after install completes."

else
  err "Unsupported platform: $OS_RAW"
  err "On Windows PowerShell run: irm https://raw.githubusercontent.com/finch-devsoft/finch-code/main/windows-dl/docker.ps1 | iex"
  exit 1
fi

install_finch_docker_helper || true

if has_docker; then
  docker --version || true
  docker compose version 2>/dev/null || true
fi

if docker_running || [ -n "$SUDO" -a "$OS_KIND" = "linux" ]; then
  ok "Docker is installed!"
  if [ "$DO_VERIFY" -eq 1 ]; then
    say "Running verification container (hello-world)..."
    docker run --rm hello-world || sudo_run docker run --rm hello-world || true
  fi
  say "Usage with your IDEs:"
  echo "  finch-docker run-project finch-pyde .     # run your Python project inside Docker (shared folder)"
  echo "  finch-docker run-project finch-script .   # run a Node container for Finch Script"
  echo "  finch-docker ps                          # list running Finch dev containers"
  echo "  finch-docker shell finch-pyde             # open a shell inside the container"
  echo "  finch-docker ide-gui finch-pyde           # run a Finch IDE inside Docker (X11)"
  echo "Or just run 'docker ...' in any Finch IDE's integrated terminal!"
else
  warn "Docker installed, but the daemon isn't reachable yet."
  if [ "$OS_KIND" = "macos" ]; then
    warn "Open Docker Desktop from Applications and wait for the whale icon to say 'Docker is running'."
  else
    warn "Start Docker with 'sudo systemctl start docker' and re-login for group permissions."
  fi
fi
