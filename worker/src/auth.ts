/**
 * auth.ts — GitHub App JWT signer + installation token cache.
 *
 * Uses `jose` for JWT signing (works in Cloudflare Workers; node:crypto does not).
 * Uses `caches.default` (per-colo) for token caching — on cache miss the Worker
 * mints a fresh token. Tokens expire in 55 minutes (GitHub allows up to 60).
 *
 * Env vars required (bound as Worker secrets):
 *   GITHUB_APP_ID             — numeric string, e.g. "3497714"
 *   GITHUB_APP_PRIVATE_KEY    — full PEM (RSA or PKCS8) from the GitHub App credential
 *   GITHUB_APP_INSTALLATION_ID — numeric string from the installation URL
 */

import { SignJWT, importPKCS8 } from "jose";

export interface Env {
  GITHUB_APP_ID: string;
  GITHUB_APP_PRIVATE_KEY: string;
  GITHUB_APP_INSTALLATION_ID: string;
  ATLAS_REPO: string;
  readonly ATLAS_ORIGIN?: string;
}

/** Cache key in caches.default. Must be a full URL string. */
const TOKEN_CACHE_KEY = "https://cache.internal/github-installation-token";

/**
 * Returns a fresh GitHub App JWT (10-minute validity).
 * The JWT is used only to request an installation access token.
 */
async function makeAppJwt(appId: string, privateKeyPem: string): Promise<string> {
  // GitHub requires RS256 and the key as PKCS#8 DER.
  // The PEM from GitHub is PKCS#1 (RSA PRIVATE KEY header) or PKCS#8.
  // jose's importPKCS8 accepts PKCS#8 ("PRIVATE KEY" header).
  // If the PEM uses the RSA header we need to normalise it.
  const normPem = privateKeyPem.includes("BEGIN RSA PRIVATE KEY")
    ? pkcs1ToPkcs8Pem(privateKeyPem)
    : privateKeyPem;

  const privateKey = await importPKCS8(normPem, "RS256");

  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "RS256" })
    .setIssuedAt(now - 60) // 60 s clock skew buffer
    .setExpirationTime(now + 9 * 60) // 9 minutes
    .setIssuer(appId)
    .sign(privateKey);
}

/**
 * Converts a PKCS#1 RSA private key PEM to PKCS#8.
 * This is a header-swap plus DER re-wrap; works for GitHub-issued keys
 * because GitHub always issues RSA keys already wrapped in PKCS#1.
 *
 * jose requires PKCS#8 ("PRIVATE KEY") PEMs. GitHub distributes PKCS#1
 * ("RSA PRIVATE KEY") PEMs. We convert by wrapping the raw key in a
 * PKCS#8 DER envelope.
 */
function pkcs1ToPkcs8Pem(pkcs1Pem: string): string {
  // Strip headers and decode
  const b64 = pkcs1Pem
    .replace(/-----BEGIN RSA PRIVATE KEY-----/, "")
    .replace(/-----END RSA PRIVATE KEY-----/, "")
    .replace(/\s+/g, "");

  // PKCS#8 wraps PKCS#1 in a sequence with an AlgorithmIdentifier for rsaEncryption.
  // AlgorithmIdentifier for rsaEncryption (OID 1.2.840.113549.1.1.1):
  //   30 0d 06 09 2a 86 48 86 f7 0d 01 01 01 05 00
  const algId = new Uint8Array([
    0x30, 0x0d,
    0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01,
    0x05, 0x00
  ]);

  // Decode the PKCS#1 DER bytes
  const pkcs1Der = base64Decode(b64);

  // Wrap as OCTET STRING
  const octetStr = derTag(0x04, pkcs1Der);
  // Wrap alg + octetStr in outer SEQUENCE (version=0 integer first)
  const version = new Uint8Array([0x02, 0x01, 0x00]); // INTEGER 0
  const inner = concat(version, algId, octetStr);
  const pkcs8Der = derTag(0x30, inner);

  // Re-encode as PEM
  const pkcs8B64 = base64Encode(pkcs8Der);
  const wrapped = pkcs8B64.match(/.{1,64}/g)?.join("\n") ?? pkcs8B64;
  return `-----BEGIN PRIVATE KEY-----\n${wrapped}\n-----END PRIVATE KEY-----`;
}

function derTag(tag: number, content: Uint8Array): Uint8Array {
  const len = content.length;
  let lenBytes: Uint8Array;
  if (len < 0x80) {
    lenBytes = new Uint8Array([len]);
  } else if (len < 0x100) {
    lenBytes = new Uint8Array([0x81, len]);
  } else {
    lenBytes = new Uint8Array([0x82, (len >> 8) & 0xff, len & 0xff]);
  }
  return concat(new Uint8Array([tag]), lenBytes, content);
}

function concat(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((n, a) => n + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function base64Decode(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function base64Encode(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

/**
 * Returns a valid GitHub installation access token.
 * Tries caches.default first; mints a fresh one on miss.
 * Cached for 55 minutes (GitHub tokens last 60 min, 5-min safety margin).
 */
export async function getInstallationToken(env: Env): Promise<string> {
  const cache = caches.default;

  // Try cache
  const cached = await cache.match(TOKEN_CACHE_KEY);
  if (cached) {
    const body = await cached.json<{ token: string }>();
    return body.token;
  }

  // Mint a new token
  const jwt = await makeAppJwt(env.GITHUB_APP_ID, env.GITHUB_APP_PRIVATE_KEY);

  const resp = await fetch(
    `https://api.github.com/app/installations/${env.GITHUB_APP_INSTALLATION_ID}/access_tokens`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${jwt}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "athens-atlas-worker/1.0"
      }
    }
  );

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`GitHub installation token request failed (${resp.status}): ${text}`);
  }

  const data = await resp.json<{ token: string; expires_at: string }>();

  // Cache for 55 minutes
  const tokenResp = new Response(JSON.stringify({ token: data.token }), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": `max-age=${55 * 60}`
    }
  });
  await cache.put(TOKEN_CACHE_KEY, tokenResp);

  return data.token;
}
