function requireEnv(value: string | undefined, name: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(
      `Missing required environment variable: ${name}. Add it to .env.local or the deployment environment.`,
    );
  }
  return value;
}

export const publicEnv = {
  // Next.js only exposes public variables to browser bundles when their full
  // names are statically visible here. A dynamic process.env[name] lookup is
  // undefined in client components after deployment.
  SUPABASE_URL: requireEnv(process.env.NEXT_PUBLIC_SUPABASE_URL, "NEXT_PUBLIC_SUPABASE_URL"),
  SUPABASE_ANON_KEY: requireEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, "NEXT_PUBLIC_SUPABASE_ANON_KEY"),
};
