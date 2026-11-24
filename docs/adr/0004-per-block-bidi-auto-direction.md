# Per-Block Bidirectional Auto-Direction Strategy

Applying global document-level RTL (`dir="rtl"`) disrupts English paragraphs, code blocks, and technical formulas commonly mixed into Persian documentation. We chose per-block automatic direction detection based on first strong Unicode characters, allowing each block node to independently manage its writing direction while offering manual hotkey and menu overrides.
