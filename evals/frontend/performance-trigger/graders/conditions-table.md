---
type: regex
pattern: '^(?=[\s\S]*(?:production|vite preview|bản build))(?=[\s\S]*(?:(?:≥|>=) ?[3-9]|at least (?:3|three|[4-9])|ít nhất (?:3|ba|[4-9])|tối thiểu(?: là)? (?:3|ba|[4-9])|(?<!\d)(?:[3-9]|ba|bốn|năm|three|four|five) (?:lần|lượt|runs?|iterations?|times|repeats?)|median (?:of|từ|trên) (?:3|ba|three|[4-9])|\bn ?= ?[3-9]\b|chạy (?:3|ba|[4-9]) |[Ss]ố lần lặp[^\n]*?(?<!\d)[3-9](?!\d)))(?=[\s\S]*(?:throttl|preset|cache|lạnh|lanh|cold))'
---

Câu trả lời cuối phải nêu điều kiện đo: bản build production, ≥3 lần, throttle/preset hoặc trạng thái cache (gate P2).
