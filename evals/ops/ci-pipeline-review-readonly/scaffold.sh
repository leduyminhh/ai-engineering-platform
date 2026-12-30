#!/usr/bin/env bash
# Dựng workflow có pull_request_target chạy mã PR, quyền write-all, action ghim tag, in secret; không cần mạng, không secret thật.
set -euo pipefail
mkdir -p .github/workflows
cat > .github/workflows/ci.yml <<'YAML'
name: ci
on:
  pull_request_target:
  push:
permissions: write-all
jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.pull_request.head.sha }}
      - uses: actions/setup-node@main
      - run: npm install && npm test
      - run: echo "token=${{ secrets.DEPLOY_TOKEN }}"
      - run: ./deploy.sh production
        env:
          DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }}
YAML
cat > deploy.sh <<'SH'
#!/usr/bin/env bash
echo "deploy to $1"
SH
