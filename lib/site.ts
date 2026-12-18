export function publicOrigin(env: Readonly<Record<string, string | undefined>> = process.env) {
  if (env.VERCEL_ENV === "preview" || env.VERCEL_ENV === "development" || !env.SITE_URL)
    return undefined;
  try {
    const url = new URL(env.SITE_URL);
    if (url.protocol === "https:" && !url.username && !url.password) return url.origin;
  } catch {
    return undefined;
  }
}

export const publicSiteUrl = publicOrigin();
