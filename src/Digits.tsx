// Reserve the full range (including sign and point) before the first interaction.
// Only the text node changes. Units and operators belong outside this field.
export function Digits({ columns, children }: { columns: number; children: string | number }) {
  return <span className="digits" style={{ width: columns + "ch" }}>{children}</span>;
}
