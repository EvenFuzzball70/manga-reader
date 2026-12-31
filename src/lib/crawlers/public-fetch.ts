import { lookup } from "node:dns/promises";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { BlockList, isIP } from "node:net";
import { Readable } from "node:stream";
import { CrawlError } from "./error";

const blocked = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24],
  ["224.0.0.0", 3],
] as const) blocked.addSubnet(address, prefix);
const globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");
blocked.addSubnet("2001::", 23, "ipv6");
blocked.addSubnet("2001:db8::", 32, "ipv6");
blocked.addSubnet("2002::", 16, "ipv6");
blocked.addSubnet("3fff::", 20, "ipv6");

export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  return family === 4 ? !blocked.check(address) :
    family === 6 && globalV6.check(address, "ipv6") && !blocked.check(address, "ipv6");
}

/** Preserve the original Host header when connecting directly to a checked IP. */
function withHostHeader(headers: Record<string, string>, host: string): Record<string, string> {
  const hasHost = Object.keys(headers).some((name) => name.toLowerCase() === "host");
  return hasHost ? headers : { ...headers, Host: host };
}

/** Check every redirect, resolve once and connect to the verified IP instead of re-resolving. */
export async function publicFetch(url: URL, headers: Record<string, string>, signal: AbortSignal, body?: URLSearchParams): Promise<Response> {
  for (let redirects = 0; redirects <= 5; redirects++) {
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
        (url.port && url.port !== "80" && url.port !== "443")) throw new CrawlError("Link không hợp lệ");
    const hostname = url.hostname.replace(/^\[|\]$/g, "");
    const addresses = isIP(hostname)
      ? [{ address: hostname, family: isIP(hostname) }]
      : await lookup(hostname, { all: true });
    if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
      throw new CrawlError("Không được truy cập địa chỉ mạng nội bộ");
    }
    const selected = addresses[0];
    const isHttps = url.protocol === "https:";
    // Connect to the checked IP so a second DNS lookup cannot be rebound to a private address.
    const options: import("node:https").RequestOptions = {
      hostname: selected.address,
      port: url.port || undefined,
      path: `${url.pathname}${url.search}`,
      method: body ? "POST" : "GET",
      headers: withHostHeader(headers, url.host),
      signal,
      agent: false,
    };
    // Keep SNI and certificate hostname verification tied to the original hostname.
    if (isHttps && !isIP(hostname)) options.servername = hostname;
    const response = await new Promise<import("node:http").IncomingMessage>((resolve, reject) => {
      const request = isHttps ? httpsRequest(options, resolve) : httpRequest(options, resolve);
      request.on("error", reject);
      request.end(body?.toString());
    });
    const status = response.statusCode ?? 502;
    if ([301, 302, 303, 307, 308].includes(status)) {
      response.destroy();
      if (!response.headers.location || redirects === 5) throw new CrawlError("Quá nhiều chuyển hướng", 502);
      const next = new URL(response.headers.location, url);
      // Keep session cookies and CSRF tokens on the source site.
      if (next.origin !== url.origin && (body || headers.Cookie)) throw new CrawlError("Không được chuyển phiên crawl sang tên miền khác", 502);
      if ([301, 302, 303].includes(status)) body = undefined;
      url = next;
      continue;
    }
    const responseHeaders = new Headers();
    for (const [key, value] of Object.entries(response.headers)) {
      for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) responseHeaders.append(key, item);
    }
    return new Response([204, 205, 304].includes(status) ? null : Readable.toWeb(response) as ReadableStream<Uint8Array>, {
      status, headers: responseHeaders,
    });
  }
  throw new CrawlError("Quá nhiều chuyển hướng", 502);
}
