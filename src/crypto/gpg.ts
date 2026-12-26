import { createMessage, decrypt, decryptSessionKeys, encrypt, generateKey, readMessage, type PrivateKey, type PublicKey, type SessionKey } from 'openpgp';
import { fail } from './errors';
import type { RsaBits } from './rsa';

/** A key that certifies and signs, with a subkey that encrypts. No expiry and no passphrase. */
export async function generateGpgKeyPair(bits: RsaBits, name: string, email: string): Promise<{ privateKey: string; publicKey: string }> {
  name = name.trim();
  email = email.trim();
  // The identity is stored as "Name (comment) <email>".
  if (!name || /[<>()\p{Cc}]/u.test(name)) fail('input', 'Enter a name for the GPG key, without brackets.');
  if (!/^[^\s<>()@]+@[^\s<>()@]+$/.test(email)) fail('input', 'Enter a valid email address for the GPG key.');
  const { privateKey, publicKey } = await generateKey({ type: 'rsa', rsaBits: bits, userIDs: { name, email }, format: 'armored' });
  return { privateKey, publicKey };
}

export async function gpgEncrypt(data: Uint8Array, keys: PublicKey[]): Promise<string> {
  return encrypt({ message: await createMessage({ binary: data }), encryptionKeys: keys, format: 'armored' });
}

/** Returns undefined when no key matches. */
export async function gpgDecrypt(file: string | Uint8Array, keys: PrivateKey[]): Promise<Uint8Array | undefined> {
  const message = await (typeof file === 'string' ? readMessage({ armoredMessage: file }) : readMessage({ binaryMessage: file })).catch(() =>
    fail('malformed', 'The GPG message is damaged or incomplete.'),
  );
  const found = keys.length ? await decryptSessionKeys({ message, decryptionKeys: keys }).catch(() => undefined) : undefined;
  // The algorithm is only missing from version 6 messages, which carry it elsewhere.
  const sessionKeys = found as SessionKey[] | undefined;
  if (!sessionKeys) return undefined;
  try {
    return (await decrypt({ message, sessionKeys, format: 'binary', config: { maxDecompressedMessageSize: 100 * 1024 * 1024 } })).data as Uint8Array;
  } catch {
    return fail('integrity', 'Integrity check failed: the GPG message was altered or is damaged.');
  }
}
