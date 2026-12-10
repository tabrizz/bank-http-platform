#!/usr/bin/env bash
# Instala los tarballs generados en un proyecto vacío, fuera del monorepo,
# y comprueba que se pueden importar en ESM y en CJS. Es la prueba de que el
# paquete distribuible funciona como dependencia independiente, sin los
# atajos del workspace (symlinks, rutas relativas, dependencias hoisteadas).
set -euo pipefail

PACKS_DIR="$(cd "${1:?usage: smoke-test-packages.sh <dir-with-tgz>}" && pwd)"
WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT

cd "$WORK_DIR"
npm init -y >/dev/null
npm install --no-audit --no-fund --silent \
  "$PACKS_DIR"/fe-platform-http-client-[0-9]*.tgz \
  "$PACKS_DIR"/fe-platform-http-client-react-*.tgz \
  "$PACKS_DIR"/fe-platform-http-client-vue-*.tgz \
  react@19 vue@3

node --input-type=module -e "
  const core = await import('@fe-platform/http-client');
  const react = await import('@fe-platform/http-client-react');
  const vue = await import('@fe-platform/http-client-vue');
  if (typeof core.createHttpClient !== 'function') throw new Error('core ESM export missing');
  if (typeof react.useQuery !== 'function') throw new Error('react ESM export missing');
  if (typeof vue.useQuery !== 'function') throw new Error('vue ESM export missing');
  console.log('ESM imports OK');
"

node -e "
  const core = require('@fe-platform/http-client');
  if (typeof core.createRequestStore !== 'function') throw new Error('core CJS export missing');
  console.log('CJS require OK');
"
