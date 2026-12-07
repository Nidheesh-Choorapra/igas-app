#!/bin/sh
set -eu
mkdir -p /srv/igas/storage/agreements
chown -R node:node /srv/igas/storage
exec runuser -u node -- "$@"
