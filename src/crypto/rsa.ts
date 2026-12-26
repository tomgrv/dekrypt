import { Stanza, type Identity, type Recipient } from 'age-encryption';
import { fail } from './errors';

export type RsaBits = 2048 | 3072 | 4096;
type Bytes = Uint8Array<ArrayBuffer>;

const pem = (label: string, der: ArrayBuffer) => {
  const base64 = btoa(String.fromCharCode(...new Uint8Array(der)));
  return `-----BEGIN ${label}-----\n${base64.match(/.{1,64}/g)!.join('\n')}\n-----END ${label}-----\n`;
};
const fromBase64 = (text: string): Bytes => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromPem = (text: string) => fromBase64(text.replace(/-----[^-]+-----/g, '').replace(/\s/g, ''));

/** The files name no algorithm, so the pair works for signing (PKCS#1 v1.5 and PSS) and for age encryption. */
export async function generateRsaKeyPair(bits: RsaBits): Promise<{ privateKey: string; publicKey: string; sshPublicKey: string }> {
  const pair = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: bits, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  );
  return {
    privateKey: pem('PRIVATE KEY', await crypto.subtle.exportKey('pkcs8', pair.privateKey)),
    publicKey: pem('PUBLIC KEY', await crypto.subtle.exportKey('spki', pair.publicKey)),
    sshPublicKey: `ssh-rsa ${toBase64(sshKey(await crypto.subtle.exportKey('jwk', pair.publicKey)))}\n`,
  };
}

// ---------------------------------------------------------------- age and sops
// Both accept RSA keys as SSH keys: https://pkg.go.dev/filippo.io/age/agessh

const OAEP = { name: 'RSA-OAEP', hash: 'SHA-256' };
const WRAP = { name: 'RSA-OAEP', label: new TextEncoder().encode('age-encryption.org/v1/ssh-rsa') };

/** SSH wire format: "ssh-rsa", exponent, modulus, each after its length. */
function sshKey({ e, n }: JsonWebKey): Bytes {
  // A number that starts with a high bit takes a leading zero, or it would read as negative.
  const number = (bytes: Bytes) => (bytes[0] & 0x80 ? [0, ...bytes] : [...bytes]);
  const fields = [[...new TextEncoder().encode('ssh-rsa')], number(fromBase64(e!)), number(fromBase64(n!))];
  return new Uint8Array(fields.flatMap((f) => [0, 0, f.length >> 8, f.length & 255, ...f]));
}

const tagOf = async (ssh: Bytes) => toBase64(new Uint8Array(await crypto.subtle.digest('SHA-256', ssh)).subarray(0, 4)).replace(/=+$/, '');

/** Reads a PEM public key or an "ssh-rsa AAAA..." line. `name` is the SSH form, which SOPS files hold. */
export async function parseRsaRecipient(text: string): Promise<{ name: string; recipient: Recipient }> {
  let key: CryptoKey;
  if (text.startsWith('ssh-rsa')) {
    const wire = fromBase64(text.split(/\s+/)[1]);
    const fields: Bytes[] = [];
    for (let at = 0; at < wire.length; ) {
      const length = new DataView(wire.buffer).getUint32(at);
      fields.push(wire.slice(at + 4, at + 4 + length));
      at += 4 + length;
    }
    const [e, n] = fields.slice(1).map((f) => toBase64(f[0] ? f : f.slice(1)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''));
    key = await crypto.subtle.importKey('jwk', { kty: 'RSA', e, n }, OAEP, true, ['encrypt']);
  } else {
    key = await crypto.subtle.importKey('spki', fromPem(text), OAEP, true, ['encrypt']);
  }
  if ((key.algorithm as RsaKeyAlgorithm).modulusLength < 2048) fail('invalid-key', 'RSA keys must have at least 2048 bits.');
  const ssh = sshKey(await crypto.subtle.exportKey('jwk', key));
  const tag = await tagOf(ssh);
  return {
    name: `ssh-rsa ${toBase64(ssh)}`,
    recipient: {
      wrapFileKey: async (fileKey) => [new Stanza(['ssh-rsa', tag], new Uint8Array(await crypto.subtle.encrypt(WRAP, key, new Uint8Array(fileKey))))],
    },
  };
}

export async function parseRsaIdentity(text: string): Promise<Identity> {
  const key = await crypto.subtle.importKey('pkcs8', fromPem(text), OAEP, true, ['decrypt']);
  const tag = await tagOf(sshKey(await crypto.subtle.exportKey('jwk', key)));
  return {
    async unwrapFileKey(stanzas) {
      for (const { args, body } of stanzas) {
        if (args[0] !== 'ssh-rsa' || args[1] !== tag) continue;
        // The tag is short, so it can also match another key.
        const fileKey = await crypto.subtle.decrypt(WRAP, key, new Uint8Array(body)).catch(() => undefined);
        if (fileKey) return new Uint8Array(fileKey);
      }
      return null;
    },
  };
}
