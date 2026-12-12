#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${APP_DIR:-/opt/banalna/app}"
INITIAL_DATA_DIR="${INITIAL_DATA_DIR:-/opt/banalna/initial-data}"
COMPOSE=(docker compose --project-name banalna --env-file "$APP_DIR/.env" -f "$APP_DIR/compose.yaml" -f "$APP_DIR/compose.production.yaml")
DATABASE_DUMP="$INITIAL_DATA_DIR/banalna.sql"
UPLOADS_DIR="$INITIAL_DATA_DIR/uploads"

if [[ ! -f "$APP_DIR/.env" ]]; then
  echo "Missing $APP_DIR/.env; create it from .env.example and set production values." >&2
  exit 1
fi

"${COMPOSE[@]}" config --quiet
"${COMPOSE[@]}" up -d --wait --wait-timeout 180 db

if [[ -e "$DATABASE_DUMP" || -e "$UPLOADS_DIR" ]]; then
  if [[ ! -f "$DATABASE_DUMP" || ! -d "$UPLOADS_DIR" ]]; then
    echo "Initial data must include both banalna.sql and the uploads directory." >&2
    exit 1
  fi

  if [[ ! -f "$INITIAL_DATA_DIR/.database-imported" ]]; then
    table_count="$("${COMPOSE[@]}" exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql --batch --skip-column-names --user=root --execute="SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='\''banalna'\'';"')"
    if [[ "$table_count" != "0" ]]; then
      echo "Database banalna is not empty; refusing to import the initial dump over existing data." >&2
      exit 1
    fi

    echo "Importing the initial MySQL dump into the empty database."
    "${COMPOSE[@]}" exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --user=root banalna' < "$DATABASE_DUMP"
    touch "$INITIAL_DATA_DIR/.database-imported"
  fi

  if [[ ! -f "$INITIAL_DATA_DIR/.uploads-imported" ]]; then
    echo "Copying initial author uploads into the persistent Docker volume."
    docker run --rm --user 0:0 \
      --volume banalna_uploads:/destination \
      --volume "$UPLOADS_DIR:/source:ro" \
      alpine:3.21 \
      sh -ec '
        for source in /source/*; do
          [ -f "$source" ] || continue
          target="/destination/${source##*/}"
          if [ ! -e "$target" ]; then
            cp -a "$source" "$target"
          fi
        done
        chown -R 10001:10001 /destination
      '
    touch "$INITIAL_DATA_DIR/.uploads-imported"
  fi
fi

"${COMPOSE[@]}" up -d --build --wait --wait-timeout 300
