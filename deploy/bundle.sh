#!/bin/sh
# Packs site/ into deploy/smile.tar.gz. Upload it to the public bucket "site" as smile-vN.tar.gz, then put the
# printed checksum and the new name into build.sh and deploy.
set -e
cd "$(dirname "$0")"
tar --sort=name --mtime=2026-12-24 --owner=0 --group=0 -czf smile.tar.gz -C ../site .
sha256sum smile.tar.gz
