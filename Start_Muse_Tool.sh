#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js is not installed. Please install Node.js LTS from https://nodejs.org/"
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "[1/2] Installing dependencies (first run)..."
  npm install
fi

echo "[Auto-Update] Checking GitHub for updates..."
node scripts/auto-update.js

echo "[2/2] Checking Playwright Chromium..."
node scripts/ensure-playwright.js

echo "Starting Muse Director Studio..."
node server.js
