import { generateKey } from 'openpgp';
import { fail } from './errors';
import type { RsaBits } from './rsa';

/** One key that certifies and signs. No encryption subkey, no expiry and no passphrase. */
export async function generateGpgKeyPair(bits: RsaBits, name: string, email: string): Promise<{ privateKey: string; publicKey: string }> {
  name = name.trim();
  email = email.trim();
  // The identity is stored as "Name (comment) <email>".
  if (!name || /[<>()\p{Cc}]/u.test(name)) fail('input', 'Enter a name for the GPG key, without brackets.');
  if (!/^[^\s<>()@]+@[^\s<>()@]+$/.test(email)) fail('input', 'Enter a valid email address for the GPG key.');
  const { privateKey, publicKey } = await generateKey({ type: 'rsa', rsaBits: bits, userIDs: { name, email }, subkeys: [], format: 'armored' });
  return { privateKey, publicKey };
}
