// Use the existing signup API. Each visitor gets an independent fan identity.
// Never put a shared demo password or a real email address in the client.
export function createDemoCredentials(cryptoSource = globalThis.crypto) {
  if (!cryptoSource?.getRandomValues) {
    throw new Error('Quick demo requires a secure browser connection.');
  }

  function randomHex(size) {
    const bytes = cryptoSource.getRandomValues(new Uint8Array(size));
    return Array.from(bytes, byte =>
      byte.toString(16).padStart(2, '0')
    ).join('');
  }

  const id = randomHex(16);

  return {
    name: `Demo fan ${id.slice(0, 6)}`,
    email: `demo-${id}@krikbuzz.invalid`,
    password: randomHex(32),
  };
}

export function isQuickDemoAccount(email) {
  return typeof email === 'string' &&
    /^demo-[0-9a-f]{32}@krikbuzz\.invalid$/.test(email);
}
