/**
 * Values that differ between deployments live in environment variables so a
 * fork does not have to edit source files.
 *
 * VITE_SITE_URL   public address of this deployment (shown on the About page)
 * VITE_REPO_URL   public code repository (shown on the About page)
 */
/** Trim a trailing slash and treat a missing env value as empty. */
export function cleanEnv(value: string | undefined): string {
  return value?.replace(/\/+$/, "") ?? "";
}

const siteUrl = cleanEnv(import.meta.env.VITE_SITE_URL as string | undefined);
const repoUrl = cleanEnv(import.meta.env.VITE_REPO_URL as string | undefined);

export const SITE = {
  siteUrl,
  repoUrl,
  sourceRepo: "https://github.com/RobSis/middle-earth-genealogy-project",
  newSourceRepo: "https://github.com/MHShokuhi/middle-earth-genealogy-project",
  arda: "https://arda.ir/",
  ardaEncyclopedia: "https://arda.ir/encyclopediaofarda/",
  tolkienGateway: "https://tolkiengateway.net/",
  encyclopediaOfArda: "https://www.encyclopedia-of-arda.com/",
} as const;
