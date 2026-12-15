import { readFileSync } from "node:fs";
import type { Offer } from "./types.js";

export function loadRegistry(path: string): Offer[] {
  const data = JSON.parse(readFileSync(path, "utf8")) as { offers: Offer[] };
  if (!Array.isArray(data.offers)) throw new Error("registry must have an offers array");
  return data.offers;
}
