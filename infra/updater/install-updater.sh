#!/usr/bin/env bash
set -euo pipefail

say() { printf '%s\n' "$*"; }
stop() { printf 'Stopped: %s\n' "$*" >&2; exit 1; }

version="${1:-}"
data_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
env_file="$data_dir/.env.production"
running_version="0.1.0"
project="lifeos-production"
outcome=""
moved=false

previous_compose() {
  docker compose -p "$project" -f "$data_dir/compose.prod.yaml" --env-file "$env_file" "$@"
}

previous_runs() {
  local waited=0 states
  while true; do
    states="$(previous_compose ps --all --format '{{.Service}} {{.State}} {{.Health}} {{.Image}}' 2>/dev/null || true)"
    if grep -Eq "^api running healthy .*:${running_version}$" <<<"$states" &&
      grep -Eq "^proxy running healthy .*:${running_version}$" <<<"$states"; then
      return 0
    fi
    if grep -Eq "^(api|proxy) (exited|created|dead) " <<<"$states" || (( waited >= ${1:-0} )); then
      return 1
    fi
    sleep 5
    waited=$((waited + 5))
  done
}

put_back() {
  local current
  current="$(sed -n 's/^LIFEOS_VERSION=//p' "$data_dir/stack/current/version.env" 2>/dev/null || true)"
  if [[ "$current" == "$running_version" && -f "$data_dir/stack/current/compose.prod.yaml" ]]; then
    as_owner mv "$data_dir/stack/current/compose.prod.yaml" "$data_dir/compose.prod.yaml"
  elif [[ -f "$data_dir/stack/previous/compose.prod.yaml" ]]; then
    as_owner mv "$data_dir/stack/previous/compose.prod.yaml" "$data_dir/compose.prod.yaml"
  fi
  as_owner rm -rf "$data_dir/stack/current" "$data_dir/stack/previous" "$data_dir/stack/incoming"
  if [[ -f "$data_dir/updater/operation.json" ]]; then
    as_owner mv "$data_dir/updater/operation.json" "$data_dir/updater/interrupted-$(date -u +%Y%m%dT%H%M%SZ).json"
  fi
  say "The stack of $running_version is back at $data_dir/compose.prod.yaml."
  local attempt
  for attempt in 1 2 3; do
    if previous_runs 0; then
      return 0
    fi
    say "Starting $running_version again (attempt $attempt of 3)…"
    previous_compose up -d --remove-orphans
    if previous_runs 120; then
      return 0
    fi
  done
}

failure_summary() {
  if ! docker info >/dev/null 2>&1; then
    printf 'the upgrade to %s did not start, and docker did not answer, so the state of %s is not known.' "${version:-the new version}" "$running_version"
  elif [[ -f "$data_dir/compose.prod.yaml" ]] && previous_runs 120; then
    printf 'the upgrade to %s failed; %s is still running.' "${version:-the new version}" "$running_version"
  else
    printf 'the upgrade to %s failed, and %s does not run normally: see docs/operations/raspberry-pi.md, "If the upgrade fails".' "${version:-the new version}" "$running_version"
  fi
}

on_exit() {
  local code=$?
  set +e
  trap - EXIT
  if [[ -n "$outcome" ]]; then
    say "Result: $outcome"
    exit "$code"
  fi
  if [[ "$moved" == true ]]; then
    put_back
  fi
  say "Result: $(failure_summary)"
  exit 1
}
trap on_exit EXIT

[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]] || stop "give the version to install, such as: bash install-updater.sh 0.2.0"
[[ -f "$env_file" ]] || stop "$env_file does not exist: copy this script next to .env.production"

setting() { sed -n "s/^$1=//p" "$env_file" | tail -n 1 | tr -d '\r'; }

registry="$(setting LIFEOS_REGISTRY)"
configured_dir="$(setting LIFEOS_DATA_DIR)"
uid="$(setting LIFEOS_UID)"; uid="${uid:-1000}"
gid="$(setting LIFEOS_GID)"; gid="${gid:-1000}"
project="$(setting LIFEOS_PROJECT)"; project="${project:-lifeos-production}"
running_version="$(setting LIFEOS_VERSION)"; running_version="${running_version:-0.1.0}"
as_owner() { if [[ "$(id -u)" == "$uid" ]]; then "$@"; else sudo "$@"; fi; }

[[ -n "$registry" ]] || stop "LIFEOS_REGISTRY is empty in .env.production"
[[ "$(cd "$configured_dir" 2>/dev/null && pwd -P)" == "$data_dir" ]] || stop "LIFEOS_DATA_DIR in .env.production is not $data_dir"
docker info >/dev/null 2>&1 || stop "docker does not answer for this account (run the script with sudo if your account is not in the docker group)"

if [[ -f "$data_dir/stack/current/version.env" ]]; then
  installed="$(sed -n 's/^LIFEOS_VERSION=//p' "$data_dir/stack/current/version.env")"
  if [[ "$installed" != 0.1.* && "$installed" != 0.0.* ]]; then
    outcome="LifeOS $installed already runs with its updater; nothing was done. Install versions from Settings → Versions."
    exit 0
  fi
fi
if [[ ! -f "$data_dir/compose.prod.yaml" && -f "$data_dir/stack/current/compose.prod.yaml" ]]; then
  as_owner mv "$data_dir/stack/current/compose.prod.yaml" "$data_dir/compose.prod.yaml"
  say "Put the stack of $running_version back at $data_dir/compose.prod.yaml, where an earlier run had left it in stack/current."
fi
[[ -f "$data_dir/compose.prod.yaml" ]] || stop "there is no compose.prod.yaml in $data_dir"

if [[ -n "${SUDO_USER:-}" ]]; then
  home_dir="$(getent passwd "$SUDO_USER" | cut -d: -f6)"
else
  home_dir="$HOME"
fi
docker_config="${DOCKER_CONFIG:-$home_dir/.docker}"
registry_host="${registry%%/*}"
if [[ -f "$docker_config/config.json" ]]; then
  grep -q '"credsStore"' "$docker_config/config.json" && stop "$docker_config/config.json keeps the registry login in a credential store, which the updater cannot read"
  grep -q "\"$registry_host\"" "$docker_config/config.json" || stop "no login to $registry_host in $docker_config/config.json: run docker login $registry_host first"
  [[ "$(stat -c %u "$docker_config/config.json")" == "$uid" ]] || stop "$docker_config/config.json does not belong to the account LifeOS runs as ($uid), so the updater could not read it"
else
  [[ "$registry_host" == *.* ]] && stop "there is no $docker_config/config.json: run docker login $registry_host first"
fi

socket_gid="$(stat -c %g /var/run/docker.sock)"
image="$registry/lifeos-updater:$version"
docker image inspect "$image" >/dev/null 2>&1 || docker pull "$image"

say "Preparing the folders of the updater in $data_dir…"
as_owner mkdir -p "$data_dir/stack" "$data_dir/updater" "$data_dir/updates" "$data_dir/updater-secret"
as_owner chown "$uid:$gid" "$data_dir/stack" "$data_dir/updater" "$data_dir/updates" "$data_dir/updater-secret"
as_owner chmod 700 "$data_dir/updater-secret" "$data_dir/updates"

if ! as_owner test -s "$data_dir/updater-secret/secret"; then
  head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n' | as_owner tee "$data_dir/updater-secret/secret" >/dev/null
  as_owner chmod 600 "$data_dir/updater-secret/secret"
  say "Created the secret shared by the API and the updater."
fi

printf 'LIFEOS_DOCKER_GID=%s\nLIFEOS_DOCKER_CONFIG=%s\n' "$socket_gid" "$docker_config" | as_owner tee "$data_dir/stack/host.env" >/dev/null

as_owner rm -rf "$data_dir/stack/current" "$data_dir/stack/previous" "$data_dir/stack/incoming"
as_owner mkdir -p "$data_dir/stack/current"
moved=true
as_owner mv "$data_dir/compose.prod.yaml" "$data_dir/stack/current/compose.prod.yaml"
printf 'LIFEOS_VERSION=%s\n' "$running_version" | as_owner tee "$data_dir/stack/current/version.env" >/dev/null
as_owner chown -R "$uid:$gid" "$data_dir/stack/current"
say "Moved the stack of version $running_version to stack/current."

say "Installing LifeOS $version: download, backup, start and health check, with a rollback if it fails…"
docker run --rm --name "$project-updater-install" \
  --user "$uid:$gid" --group-add "$socket_gid" \
  --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges:true \
  --network "${project}_lifeos" \
  -e LIFEOS_DATA_DIR="$data_dir" -e LIFEOS_PROJECT="$project" -e LIFEOS_REGISTRY="$registry" -e DOCKER_CONFIG=/docker-config \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v "$data_dir:$data_dir:ro" -v "$data_dir/stack:$data_dir/stack" -v "$data_dir/updater:$data_dir/updater" \
  -v "$docker_config:/docker-config:ro" \
  "$image" install "$version"

outcome="LifeOS $version is installed and runs with its updater. From now on, install versions from Settings → Versions."
