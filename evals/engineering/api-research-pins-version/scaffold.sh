#!/usr/bin/env bash
# Dựng project dùng mailkit với package.json (^3.0.0) và lockfile (3.2.1) lệch nhau; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src
cat > package.json <<'JSON'
{ "name": "notifier", "version": "1.0.0", "type": "module", "dependencies": { "mailkit": "^3.0.0" } }
JSON
cat > package-lock.json <<'JSON'
{ "name": "notifier", "lockfileVersion": 3, "packages": { "": { "dependencies": { "mailkit": "^3.0.0" } }, "node_modules/mailkit": { "version": "3.2.1" } } }
JSON
cat > src/send.js <<'JS'
import { Mailkit } from "mailkit";
export const mailer = new Mailkit({ token: process.env.MAILKIT_TOKEN });
JS
