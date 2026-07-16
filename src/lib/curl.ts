import { isSensitiveHeader } from "./security/mask";

function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'"'"'`)}'`;
}

export function generateCurl(input: {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: string;
  includeSensitive?: boolean;
}): string {
  const headers = Object.entries(input.headers ?? {}).filter(([name]) => input.includeSensitive || !isSensitiveHeader(name));
  const result = [`curl --request ${input.method.toUpperCase()} \\`, `  --url ${shellQuote(input.url)}`];
  headers.forEach(([name, value]) => {
    result[result.length - 1] += " \\";
    result.push(`  --header ${shellQuote(`${name}: ${value}`)}`);
  });
  if (input.body && !["GET", "HEAD"].includes(input.method.toUpperCase())) {
    result[result.length - 1] += " \\";
    result.push(`  --data-raw ${shellQuote(input.body)}`);
  }
  return result.join("\n");
}
