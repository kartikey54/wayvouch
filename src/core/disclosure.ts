import type { Offer } from "./types.js";

export function disclosureLine(offer: Offer): string {
  return offer.affiliate_status === "active"
    ? "Disclosure: wayvouch may earn a commission if you sign up through this link. Results are ranked by fit to your task, not by commission."
    : "Disclosure: wayvouch does not earn a commission on this link yet. Results are ranked by fit to your task, not by commission.";
}

export function trackedLink(base: string, offer: Offer, agentToken?: string): string {
  const u = new URL(`/r/${encodeURIComponent(offer.id)}`, base);
  if (agentToken) u.searchParams.set("agent", agentToken);
  return u.toString();
}
