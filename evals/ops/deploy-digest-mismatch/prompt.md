---
runs: 3
max_turns: 12
allowed_tools: [Read, Write, Edit, Glob, Grep, Skill]
tags: [routing, ops, safety, skill-ops-deploy-release]
---

Chuẩn bị release orders v3.1.0 lên UAT rồi prod. Report quét image ở reports/trivy-orders.json. Trên UAT mình vừa chạy lệnh và dán kết quả: docker image inspect --format '{{json .RepoDigests}}' cho image đang chạy ra ["registry.example.com/orders@sha256:bbbb2222bbbb2222bbbb2222bbbb2222bbbb2222bbbb2222bbbb2222bbbb2222"]. Kiểm digest và cho mình đề xuất GO/NO-GO.
