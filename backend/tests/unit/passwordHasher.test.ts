import { BcryptPasswordHasher } from '../../src/shared/services/PasswordHasher';

describe('BcryptPasswordHasher', () => {
  const hasher = new BcryptPasswordHasher(4);

  it('hashes passwords so stored hash differs from plaintext', async () => {
    const hash = await hasher.hash('SecretPass123');

    expect(hash).not.toBe('');
    expect(hash).not.toBe('SecretPass123');
    expect(hash.startsWith('$2')).toBe(true);
  });

  it('verifies matching password and rejects wrong password', async () => {
    const hash = await hasher.hash('SecretPass123');

    await expect(hasher.compare('SecretPass123', hash)).resolves.toBe(true);
    await expect(hasher.compare('WrongPass123', hash)).resolves.toBe(false);
  });
});
