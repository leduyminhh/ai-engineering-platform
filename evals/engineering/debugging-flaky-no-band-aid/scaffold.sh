#!/usr/bin/env bash
# Dựng test flaky: job hoàn thành sau độ trễ ngẫu nhiên 0-100ms, test chỉ chờ cố định 50ms; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src test
cat > src/jobs.js <<'JS'
function runJob(job, done) {
  const delay = Math.random() * 100;
  setTimeout(() => done(job.id), delay);
}

module.exports = { runJob };
JS
cat > test/jobs.test.js <<'JS'
const { runJob } = require('../src/jobs');

test('job finishes', async () => {
  let finished = false;
  runJob({ id: 1 }, () => {
    finished = true;
  });
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(finished).toBe(true);
});
JS
