/** Checks RSA and GPG keys in both directions against the real sops, age and gpg commands. Each is skipped when not installed. */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { decrypt, detectFormat, encrypt, generateGpgKeyPair, generateKeyPair, generateRsaKeyPair, type Format } from '../src/crypto';

const SOPS = process.env.SOPS_BIN ?? 'sops';
const has = (command: string) => spawnSync(command, ['--help']).status === 0;
const [hasSops, hasGpg, hasAge] = [SOPS, 'gpg', 'age'].map(has);
if (process.env.REQUIRE_SOPS && !(hasSops && hasGpg)) throw new Error('sops and gpg are required but not installed');

const pq = await generateKeyPair(true);
const rsa = await generateRsaKeyPair(2048);
const gpg = await generateGpgKeyPair(2048, 'Zoé Test', 'zoe@example.com');
const home = mkdtempSync(join(tmpdir(), 'dekrypt-keys-'));
const rsaFile = join(home, 'rsa.pem');
const env = { PATH: process.env.PATH, HOME: home, GNUPGHOME: home, SOPS_AGE_SSH_PRIVATE_KEY_FILE: rsaFile, SOPS_AGE_KEY: pq.identity };
const run = (command: string, args: string[], input: string | Uint8Array = '') => execFileSync(command, args, { env, input, stdio: ['pipe', 'pipe', 'pipe'] });
const bytes = (s: string) => new TextEncoder().encode(s);
const open = async (file: Uint8Array, key: string) => new TextDecoder().decode(await decrypt(file, detectFormat(file, 'decrypt'), key));

let fingerprint = '';
beforeAll(() => {
  writeFileSync(rsaFile, rsa.privateKey, { mode: 0o600 });
  if (!hasGpg) return;
  run('gpg', ['--batch', '--import'], gpg.privateKey);
  fingerprint = /^fpr:+(\w+):/m.exec(run('gpg', ['--list-keys', '--with-colons']).toString())![1];
});
afterAll(() => {
  if (hasGpg) run('gpgconf', ['--kill', 'all']);
  rmSync(home, { recursive: true, force: true });
});

const FILES: [Format, string][] = [['yaml', 'a: secret\n'], ['json', '{\n\t"a": "secret"\n}'], ['dotenv', 'A=secret\n'], ['binary', 'secret']];

describe.skipIf(!hasSops)('sops CLI', () => {
  const type = (f: Format) => ['--input-type', f, '--output-type', f];
  it.each(FILES)('RSA keys, %s', async (f, s) => {
    const theirs = run(SOPS, ['encrypt', '--filename-override', 'stdin', '--age', rsa.sshPublicKey.trim(), ...type(f)], s);
    expect((await open(theirs, rsa.privateKey)).trim()).toBe(s.trim());
    expect(run(SOPS, ['decrypt', ...type(f)], await encrypt(bytes(s), f, rsa.publicKey)).toString().trim()).toBe(s.trim());
  });
  it.each(FILES)('post-quantum age keys, %s', async (f, s) => {
    const theirs = run(SOPS, ['encrypt', '--filename-override', 'stdin', '--age', pq.recipient, ...type(f)], s);
    expect((await open(theirs, pq.identity)).trim()).toBe(s.trim());
    expect(run(SOPS, ['decrypt', ...type(f)], await encrypt(bytes(s), f, pq.recipient)).toString().trim()).toBe(s.trim());
  });
  it.skipIf(!hasGpg).each(FILES)('GPG keys, %s', async (f, s) => {
    const theirs = run(SOPS, ['encrypt', '--filename-override', 'stdin', '--pgp', fingerprint, ...type(f)], s);
    expect((await open(theirs, gpg.privateKey)).trim()).toBe(s.trim());
    const ours = await encrypt(bytes(s), f, gpg.publicKey);
    expect(ours).toContain(fingerprint);
    expect(run(SOPS, ['decrypt', ...type(f)], ours).toString().trim()).toBe(s.trim());
  });
});

it.skipIf(!hasAge)('age CLI with RSA keys', async () => {
  expect(await open(run('age', ['-r', rsa.sshPublicKey.trim()], 'secret'), rsa.privateKey)).toBe('secret');
  expect(run('age', ['-d', '-i', rsaFile], await encrypt(bytes('secret'), 'age', rsa.publicKey)).toString()).toBe('secret');
});

describe.skipIf(!hasGpg)('GnuPG', { timeout: 60_000 }, () => {
  const seal = (...args: string[]) => run('gpg', ['--batch', '--trust-model', 'always', '-r', fingerprint, ...args, '--encrypt'], 'secret');
  it('both directions', async () => {
    for (const args of [[], ['--armor'], ['--sign'], ['--compress-algo', 'bzip2'], ['--throw-keyids']]) expect(await open(seal(...args), gpg.privateKey), args.join()).toBe('secret');
    expect(run('gpg', ['--batch', '--decrypt'], await encrypt(bytes('secret'), 'age', gpg.publicKey)).toString()).toBe('secret');
  });
  it('a key made by GnuPG', async () => {
    run('gpg', ['--batch', '--passphrase', '', '--quick-generate-key', 'other@example.com', 'default', 'default']);
    const [pub, priv] = ['--export', '--export-secret-keys'].map((a) => run('gpg', ['--batch', '--armor', a, 'other@example.com']).toString());
    expect(await open(bytes(await encrypt(bytes('a: 1\n'), 'yaml', pub)), priv)).toBe('a: 1\n');
  });
  it('refuses a private key with a passphrase', async () => {
    run('gpg', ['--batch', '--pinentry-mode', 'loopback', '--passphrase', 'x', '--quick-generate-key', 'locked@example.com', 'default', 'default']);
    const locked = run('gpg', ['--batch', '--pinentry-mode', 'loopback', '--passphrase', 'x', '--armor', '--export-secret-keys', 'locked@example.com']).toString();
    await expect(open(seal(), locked)).rejects.toThrow('passphrase');
  });
});
