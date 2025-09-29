export function nowIso(): string {
  return new Date().toISOString();
}

export function generateToken(firebaseUid: string): string {
  const base = `${firebaseUid}:${Date.now()}:${Math.random().toString(36).slice(2)}`;
  return Buffer.from(base).toString('base64');
}

export function generateId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
}

export function pseudoRandom(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}


