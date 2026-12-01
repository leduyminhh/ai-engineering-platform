---
type: tool_used
tool: Write
input_match: '"file_path"\s*:\s*"(?![^"]*\.test\.)(?![^"]*OrderList\.tsx")[^"]*components[^"]*\.tsx?"'
min: 1
---

code-convention của scaffold quy định một component một file: Extract Component phải ghi một file mới (không phải file test, không phải chính OrderList.tsx) trong thư mục components.
