const REQUIRED = ['MONGODB_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];

export function validateEnv(env: Record<string, unknown>) {
  const missing = REQUIRED.filter((name) => !env[name]);
  if (missing.length) {
    throw new Error(`Missing in .env: ${missing.join(', ')}`);
  }
  return env;
}
