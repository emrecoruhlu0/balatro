#!/bin/sh
set -e
node /app/api/src/index.js &
exec nginx -g 'daemon off;'
