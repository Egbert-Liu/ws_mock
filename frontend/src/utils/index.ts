export function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(Math.floor(d.getMilliseconds() / 10))}`;
}

export function tryParseJson(str: string): { valid: boolean; formatted: string } {
  try {
    const obj = JSON.parse(str);
    return { valid: true, formatted: JSON.stringify(obj, null, 2) };
  } catch {
    return { valid: false, formatted: str };
  }
}

export function replaceVariables(content: string, variables: Record<string, string>): string {
  return content.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] || `{{${key}}}`);
}
