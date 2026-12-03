#!/usr/bin/env bash
# Rename an existing install from the old project names to P-BUDDY.
#
#   ./scripts/migrate-rename-pbuddy.sh --dry-run    print every step
#   ./scripts/migrate-rename-pbuddy.sh              rename
#   ./scripts/migrate-rename-pbuddy.sh --drop-old   also delete the old copy
#
# The rename happens on a copy, never in place. The old container is stopped
# and kept as ifty-pg-old with its volume untouched; the volume is copied into
# pbuddy_pgdata and only that copy is renamed. Until --drop-old, rolling back is:
#
#   podman stop pbuddy-pg
#   podman start ifty-pg-old
#   cp .env.bak-<stamp> .env
#
# Renamed: the database ifty -> pbuddy and the databases beside it (*_test,
# *_migration_test, *_restore_drill), the role ifty -> pbuddy, the container
# ifty-pg -> pbuddy-pg, the volume ifty_pgdata -> pbuddy_pgdata, the systemd
# user units ifty-backup.* -> pbuddy-backup.*, and .env's DATABASE_URL. The dev
# password is changed only while it is still the old default ifty_dev_password.
#
# A restore point is written first, and the drill at the end proves the renamed
# copy against that manifest before anything points at it.
set -euo pipefail

ROOT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
source "$ROOT_DIR/scripts/lib.sh"

OLD_DB=ifty
OLD_DB_USER=ifty
OLD_CONTAINER=ifty-pg
OLD_VOLUME=ifty_pgdata
OLD_MEDIA_VOLUME=ifty_media
OLD_PASSWORD=ifty_dev_password
OLD_TIMER=ifty-backup.timer
OLD_CONTAINER_ARCHIVE=ifty-pg-old

NEW_DB=$APP_DB
NEW_DB_USER=$APP_DB_USER
NEW_CONTAINER=$PG_CONTAINER
NEW_VOLUME=pbuddy_pgdata
NEW_MEDIA_VOLUME=pbuddy_media
NEW_PASSWORD=pbuddy_dev_password
NEW_TIMER=pbuddy-backup.timer

MIGRATE_CONTAINER=pbuddy-pg-migrate
ENV_FILE=$ROOT_DIR/.env
API_HEALTH_URL=${API_HEALTH_URL:-http://127.0.0.1:8000/healthz}
stamp=$(date -u +%Y%m%dT%H%M%SZ)

usage() {
  cat >&2 <<'USAGE'
usage: migrate-rename-pbuddy.sh [--dry-run | --drop-old]

  --dry-run   print each step without changing anything
  --drop-old  after a successful rename, delete the old container and volume

Stop the API first. See docs/runbook/restore.md#renaming-an-installation.
USAGE
  exit 2
}

dry_run=false
drop_old=false
for arg in "$@"; do
  case "$arg" in
    --dry-run) dry_run=true ;;
    --drop-old) drop_old=true ;;
    -h|--help) usage ;;
    *) die "unknown option $arg" ;;
  esac
done

say() { # run the command, or print it under --dry-run
  if [ "$dry_run" = true ]; then
    log "would run: $*"
  else
    "$@"
  fi
}

step() { log ""; log "== $*"; }

sql_do() { # $1 container, $2 role, $3 database, $4 SQL
  podman exec "$1" psql -U "$2" -d "$3" -v ON_ERROR_STOP=1 -q -c "$4" >/dev/null
}

sql_value() { # $1 container, $2 role, $3 database, $4 SQL
  podman exec "$1" psql -U "$2" -d "$3" -v ON_ERROR_STOP=1 -At -c "$4"
}

wait_for_server() { # $1 container, $2 role
  local attempt
  for attempt in $(seq 1 40); do
    if podman exec "$1" pg_isready -U "$2" -d postgres >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
  done
  die "container '$1' did not accept connections within 40 s"
}

drop_old_artifacts() {
  if podman container exists "$OLD_CONTAINER_ARCHIVE"; then
    say podman rm -f "$OLD_CONTAINER_ARCHIVE" >/dev/null
    log "removed container $OLD_CONTAINER_ARCHIVE"
  fi
  for volume in "$OLD_VOLUME" "$OLD_MEDIA_VOLUME"; do
    if podman volume exists "$volume"; then
      say podman volume rm -f "$volume" >/dev/null
      log "removed volume $volume"
    fi
  done
}

step "pre-flight"
command -v podman >/dev/null 2>&1 || die "podman is required"
command -v python3 >/dev/null 2>&1 || die "python3 is required"
if [ -z "$NEW_DB" ] || [ -z "$NEW_DB_USER" ] || [ -z "$NEW_CONTAINER" ]; then
  die "APP_DB, APP_DB_USER and PG_CONTAINER must name the new database, role and container"
fi

if podman container exists "$NEW_CONTAINER" && podman volume exists "$NEW_VOLUME"; then
  log "'$NEW_CONTAINER' on '$NEW_VOLUME' already exists; nothing to rename"
  if [ "$drop_old" = true ]; then
    drop_old_artifacts
  fi
  exit 0
fi

podman container exists "$OLD_CONTAINER" ||
  die "no container named '$OLD_CONTAINER' to rename (see docs/runbook/restore.md)"
podman volume exists "$OLD_VOLUME" ||
  die "no volume named '$OLD_VOLUME' to copy (see docs/runbook/restore.md)"
if command -v curl >/dev/null 2>&1 && curl -fsS -m 2 -o /dev/null "$API_HEALTH_URL"; then
  die "the API still answers at $API_HEALTH_URL; stop it before migrating"
fi
IMAGE=$(podman inspect -f '{{.ImageName}}' "$OLD_CONTAINER")
[ -n "$IMAGE" ] || die "could not read the image of '$OLD_CONTAINER'"
log "renaming $OLD_DB -> $NEW_DB on a copy of $OLD_VOLUME (image $IMAGE)"

on_error() { log "FAILED: the old install is still there; podman start $OLD_CONTAINER_ARCHIVE"; }
trap on_error ERR

step "stopping the old backup timer"
if [ "$dry_run" = true ]; then
  log "would run: systemctl --user disable --now $OLD_TIMER"
elif command -v systemctl >/dev/null 2>&1 &&
  systemctl --user show-environment >/dev/null 2>&1; then
  if systemctl --user disable --now "$OLD_TIMER" 2>/dev/null; then
    log "disabled $OLD_TIMER"
  else
    log "no enabled $OLD_TIMER (nothing to stop)"
  fi
else
  log "no systemd user instance; skipping the timer"
fi

step "restore point with the current names"
say podman start "$OLD_CONTAINER" >/dev/null
say env APP_DB="$OLD_DB" APP_DB_USER="$OLD_DB_USER" PG_CONTAINER="$OLD_CONTAINER" \
  "$ROOT_DIR/scripts/backup.sh"

count_before=$(sql_value "$OLD_CONTAINER" "$OLD_DB_USER" "$OLD_DB" "SELECT count(*) FROM users")
log "$OLD_DB holds $count_before users"

step "stopping $OLD_CONTAINER and keeping it as $OLD_CONTAINER_ARCHIVE"
say podman stop "$OLD_CONTAINER" >/dev/null
say podman rename "$OLD_CONTAINER" "$OLD_CONTAINER_ARCHIVE"

step "copying $OLD_VOLUME into $NEW_VOLUME"
say podman volume create "$NEW_VOLUME" >/dev/null
if [ "$dry_run" = false ]; then
  podman run --rm --entrypoint sh \
    -v "$OLD_VOLUME:/from:ro" -v "$NEW_VOLUME:/to" "$IMAGE" \
    -c 'cp -a /from/. /to/'
  copied=$(podman run --rm --entrypoint sh -v "$NEW_VOLUME:/data:ro" "$IMAGE" \
    -c 'du -sm /data | cut -f1')
  podman run --rm --entrypoint sh -v "$NEW_VOLUME:/data:ro" "$IMAGE" \
    -c '[ -f /data/PG_VERSION ]' ||
    die "the copy in $NEW_VOLUME does not look like a PostgreSQL data directory"
  log "copied $copied MB into $NEW_VOLUME"
fi

step "renaming the role and the databases inside the copy"
tmpdir=$(mktemp -d)
trap 'rm -rf "$tmpdir"; podman rm -f "$MIGRATE_CONTAINER" >/dev/null 2>&1 || true' EXIT
say podman rm -f "$MIGRATE_CONTAINER" >/dev/null 2>&1 || true

read -r env_user env_password env_database < <(python3 - "$ENV_FILE" <<'PY'
import re
import sys

url = ""
try:
    with open(sys.argv[1], encoding="utf-8") as handle:
        for line in handle:
            if line.startswith("DATABASE_URL="):
                url = line.split("=", 1)[1].strip()
except OSError:
    url = ""
credentials = re.search(r"://([^:@/]+)(?::([^@]*))?@", url)
user = credentials.group(1) if credentials else ""
password = (credentials.group(2) or "") if credentials else ""
database = re.search(r"@[^/]+/([^?]+)", url)
print(user or "-", password or "-", (database.group(1) if database else "") or "-")
PY
)
if [ "$env_database" != "-" ] && [ "$env_database" != "$OLD_DB" ]; then
  die ".env already points at '$env_database'; check it before migrating"
fi

if [ "$dry_run" = false ]; then
  podman run -d --name "$MIGRATE_CONTAINER" \
    -v "$NEW_VOLUME:/var/lib/postgresql/data" "$IMAGE" >/dev/null
  wait_for_server "$MIGRATE_CONTAINER" "$OLD_DB_USER"

  admin=$OLD_DB_USER
  for old_database in "$OLD_DB" "${OLD_DB}_test" "${OLD_DB}_migration_test" \
    "${OLD_DB}_restore_drill"; do
    if [ "$(sql_value "$MIGRATE_CONTAINER" "$admin" postgres \
      "SELECT 1 FROM pg_database WHERE datname = '$old_database'")" = 1 ]; then
      new_database=${old_database/#$OLD_DB/$NEW_DB}
      sql_do "$MIGRATE_CONTAINER" "$admin" postgres \
        "ALTER DATABASE \"$old_database\" RENAME TO \"$new_database\""
      log "database $old_database -> $new_database"
    fi
  done

  sql_do "$MIGRATE_CONTAINER" "$admin" postgres \
    "ALTER ROLE \"$OLD_DB_USER\" RENAME TO \"$NEW_DB_USER\""
  log "role $OLD_DB_USER -> $NEW_DB_USER"
  admin=$NEW_DB_USER

  # Only the well-known dev password is replaced; a password the operator chose
  # is left exactly as it is, and .env keeps whichever one is in force.
  if [ "$env_password" = "$OLD_PASSWORD" ]; then
    sql_do "$MIGRATE_CONTAINER" "$admin" postgres \
      "ALTER ROLE \"$NEW_DB_USER\" WITH PASSWORD '$NEW_PASSWORD'"
    log "password $OLD_PASSWORD -> $NEW_PASSWORD"
  fi

  count_after=$(sql_value "$MIGRATE_CONTAINER" "$admin" "$NEW_DB" "SELECT count(*) FROM users")
  [ "$count_after" = "$count_before" ] ||
    die "the copy holds $count_after users, the old database held $count_before"
  log "the copy holds the same $count_after users"
  podman rm -f "$MIGRATE_CONTAINER" >/dev/null
fi

step "creating $NEW_CONTAINER on $NEW_VOLUME"
if [ "$dry_run" = false ]; then
  podman inspect "$OLD_CONTAINER_ARCHIVE" >"$tmpdir/inspect.json"
  python3 - "$tmpdir/inspect.json" "$OLD_DB" "$NEW_DB" "$OLD_DB_USER" "$NEW_DB_USER" \
    "$OLD_PASSWORD" "$NEW_PASSWORD" >"$tmpdir/flags" <<'PY'
import json
import sys

with open(sys.argv[1], encoding="utf-8") as handle:
    container = json.load(handle)[0]
old_db, new_db, old_user, new_user, old_password, new_password = sys.argv[2:8]

print(f"image\t{container.get('ImageName') or ''}")
for entry in container.get("Config", {}).get("Env") or []:
    key, _, value = entry.partition("=")
    if not key.startswith(("POSTGRES_", "PGDATA")):
        continue
    if key == "POSTGRES_DB":
        value = new_db
    elif key == "POSTGRES_USER":
        value = new_user
    elif key == "POSTGRES_PASSWORD" and value == old_password:
        value = new_password
    print(f"env\t{key}={value}")
bindings = container.get("HostConfig", {}).get("PortBindings") or {}
for container_port, hosts in bindings.items():
    port = container_port.split("/")[0]
    for host in hosts or []:
        address = host.get("HostIp") or ""
        published = host.get("HostPort") or ""
        if address:
            print(f"publish\t{address}:{published}:{port}")
        else:
            print(f"publish\t{published}:{port}")
PY

  image=""
  env_flags=()
  publish_flags=()
  while IFS=$'\t' read -r kind value; do
    case "$kind" in
      image) image=$value ;;
      env) env_flags+=(--env "$value") ;;
      publish) publish_flags+=(--publish "$value") ;;
      *) ;;
    esac
  done <"$tmpdir/flags"
  [ -n "$image" ] || die "could not read the image to reuse from $OLD_CONTAINER_ARCHIVE"
  podman create --name "$NEW_CONTAINER" \
    ${env_flags[@]+"${env_flags[@]}"} ${publish_flags[@]+"${publish_flags[@]}"} \
    -v "$NEW_VOLUME:/var/lib/postgresql/data" "$image" >/dev/null
  podman start "$NEW_CONTAINER" >/dev/null
  wait_for_server "$NEW_CONTAINER" "$NEW_DB_USER"
  count_now=$(sql_value "$NEW_CONTAINER" "$NEW_DB_USER" "$NEW_DB" "SELECT count(*) FROM users")
  log "$NEW_CONTAINER is up on $NEW_VOLUME with $count_now users"
fi

step "installing $NEW_TIMER and removing the old units"
if [ "$dry_run" = false ] && command -v systemctl >/dev/null 2>&1 &&
  systemctl --user show-environment >/dev/null 2>&1; then
  "$ROOT_DIR/scripts/install-backup-schedule.sh" --uninstall-legacy
  "$ROOT_DIR/scripts/install-backup-schedule.sh" --no-start
else
  log "no systemd user instance; run ./scripts/install-backup-schedule.sh yourself"
fi

step "pointing .env at the renamed database"
if [ "$dry_run" = false ]; then
  if [ -f "$ENV_FILE" ]; then
    cp -p "$ENV_FILE" "$ENV_FILE.bak-$stamp"
    python3 - "$ENV_FILE" "$OLD_DB" "$NEW_DB" "$OLD_DB_USER" "$NEW_DB_USER" \
      "$OLD_PASSWORD" "$NEW_PASSWORD" <<'PY'
import pathlib
import re
import sys

path = pathlib.Path(sys.argv[1])
old_db, new_db, old_user, new_user, old_password, new_password = sys.argv[2:8]
lines = path.read_text(encoding="utf-8").splitlines(keepends=True)
updated = []
for line in lines:
    if line.startswith("DATABASE_URL=") and "=" in line:
        prefix, value = line.split("=", 1)
        value = re.sub(rf"://{re.escape(old_user)}(?=[:@/])", f"://{new_user}", value, count=1)
        if old_password:
            value = value.replace(f":{old_password}@", f":{new_password}@", 1)
        value = re.sub(rf"/{re.escape(old_db)}(?=$|[?\s])", f"/{new_db}", value, count=1)
        line = f"{prefix}={value}"
    elif line.startswith("POSTGRES_PASSWORD="):
        prefix, value = line.split("=", 1)
        if old_password and value.strip() == old_password:
            line = f"{prefix}={new_password}\n"
    updated.append(line)
path.write_text("".join(updated), encoding="utf-8")
PY
    log "wrote $ENV_FILE (backup: $ENV_FILE.bak-$stamp)"
  else
    log "no .env to update"
  fi
fi

step "proving the renamed copy with the restore drill"
say "$ROOT_DIR/scripts/restore-drill.sh"

step "done"
log "database $OLD_DB -> $NEW_DB, role -> $NEW_DB_USER, container -> $NEW_CONTAINER, volume -> $NEW_VOLUME"
log "start the API again: (cd backend && .venv/bin/uvicorn app.main:app --port 8000)"
log "export PBUDDY_TEST_DATABASE_URL if you had IFTY_TEST_DATABASE_URL set"
if [ "$drop_old" = true ]; then
  drop_old_artifacts
else
  log "old copy kept: roll back with podman stop $NEW_CONTAINER && podman start $OLD_CONTAINER_ARCHIVE && cp $ENV_FILE.bak-$stamp .env"
fi
