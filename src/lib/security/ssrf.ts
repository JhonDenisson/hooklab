import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

function isPrivateIp(address: string): boolean {
  if (address === "::1" || address === "0:0:0:0:0:0:0:1") return true;
  if (address.startsWith("fc") || address.startsWith("fd") || address.startsWith("fe80:")) return true;
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some(Number.isNaN)) return false;
  return (
    parts[0] === 10 ||
    parts[0] === 127 ||
    (parts[0] === 169 && parts[1] === 254) ||
    (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
    (parts[0] === 192 && parts[1] === 168) ||
    parts[0] === 0
  );
}

export async function assertSafeReplayUrl(input: string, allowPrivate = false): Promise<URL> {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error("URL de destino inválida");
  }
  if (!(["http:", "https:"] as string[]).includes(url.protocol)) throw new Error("Somente HTTP e HTTPS são permitidos");
  if (url.username || url.password) throw new Error("Credenciais embutidas na URL não são permitidas");
  if (allowPrivate) return url;

  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname === "metadata.google.internal") {
    throw new Error("Destino interno bloqueado");
  }
  const addresses = isIP(hostname) ? [{ address: hostname }] : await lookup(hostname, { all: true, verbatim: true });
  if (addresses.some(({ address }) => isPrivateIp(address))) throw new Error("Destino em rede privada bloqueado");
  return url;
}
