#!/bin/sh
set -eu
mkdir -p /app/storage/agreements
chown -R node:node /app/storage
exec runuser -u node -- "$@"
