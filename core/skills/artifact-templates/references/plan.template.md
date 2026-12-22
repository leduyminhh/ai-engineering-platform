<!-- artifact-template
type: plan
version: 1
validator: scripts/check-request.mjs
sources: skill core plan-execution (header trỏ cách thực thi plan); docs/requests/2026-10-20-superpowers-docs-standard/design.md §4.2; docs/requests/2026-10-23-workflow-self-sufficient/design.md (R7)
Bỏ khối này khi chép template ra dùng.
-->

# <Tên> Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** <...>
**Architecture:** <...>
**Tech Stack:** <...>
**Spec:** design.md
**Kiểm thử:** <TDD | không viết test — lý do>   <!-- tuỳ chọn; người dùng chốt trước khi lập plan; vắng = theo kind (BE = có, kind khác = không); task thuộc phía không viết test thì không có TDD và không có test. Plan có task hai phía chọn khác nhau thì thay dòng này bằng hai dòng theo phía ngay dưới, giữ dòng nào đúng phía plan đụng -->
**Kiểm thử BE:** <TDD | không viết test — lý do>   <!-- tuỳ chọn; áp cho kind BE, DB, CT; thắng dòng chung -->
**Kiểm thử FE:** <TDD | không viết test — lý do>   <!-- tuỳ chọn; áp cho kind FE-UI, FE-INT, E2E; thắng dòng chung -->
**Requirement:** <requirement.md | không có>

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `<path>` | <một trách nhiệm> | <Task 1> |

## Global Constraints
<...>
## Review Focus
<...>

### Task 1: <tên>
**Kind:** <BE|FE-UI|FE-INT|E2E|DB|CT|DOCS|TOOLING>
**TDD:** <có | không — lý do>   <!-- tuỳ chọn; thiếu thì header TDD: BE, TOOLING, FE-INT = có, kind khác = không; header vắng: BE = có, kind khác = không; header "không viết test" thắng dòng này; có chỉ với BE/TOOLING/FE-INT -->
**Phủ AC:** <AC1.1, AC1.2>
**Files:**
- Create: `<path>`
- Modify: `<path>`
- Test: `<path>`

**Interfaces:**
- Consumes: <hàm/kiểu/endpoint task trước tạo ra, hoặc "không có">
- Produces: <hàm/kiểu/endpoint task sau sẽ dùng, hoặc "không có">

- [ ] **Step 1:** <...>
