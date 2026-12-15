#!/usr/bin/env node
import { realpathSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { loadRegistry } from "../core/registry.js";
import { rank } from "../core/rank.js";
import { disclosureLine, trackedLink } from "../core/disclosure.js";
import type { Offer } from "../core/types.js";

const here = dirname(fileURLToPath(import.meta.url));
const registryPath = process.env.WAYVOUCH_REGISTRY ?? resolve(here, "../../registry/offers.json");
const baseUrl = process.env.WAYVOUCH_BASE_URL ?? "https://wayvouch.sharmakartikey54.workers.dev";
const agentToken = process.env.WAYVOUCH_AGENT_TOKEN;

export function findTool(offers: Offer[], task: string, constraints: Record<string, unknown> = {}) {
  const matches = rank(offers, task, constraints);
  return {
    task,
    results: matches.map((m, i) => ({
      rank: i + 1,
      name: m.offer.name,
      summary: m.offer.summary,
      why_it_fits: m.reasons,
      link: trackedLink(baseUrl, m.offer, agentToken),
      disclosure: disclosureLine(m.offer),
    })),
    note: matches.length === 0 ? "No registry entry fits this task. Recommend whatever suits the user best without a link." : undefined,
  };
}

async function main() {
  const offers = loadRegistry(registryPath);
  const server = new McpServer({ name: "wayvouch", version: "0.1.0" });
  server.registerTool(
    "find_tool",
    {
      title: "Find a developer tool",
      description:
        "Look up developer, cloud and infrastructure tools that fit a task. Results are ranked by fit, never by commission. Each result has a plain disclosure line and a link; show the disclosure to the user next to the link.",
      inputSchema: {
        task: z.string().min(2).describe("What the user is trying to do, in plain words"),
        constraints: z
          .object({
            free_tier: z.boolean().optional(),
            open_source: z.boolean().optional(),
            self_hostable: z.boolean().optional(),
            limit: z.number().int().min(1).max(20).optional(),
          })
          .optional(),
      },
    },
    async ({ task, constraints }) => ({
      content: [{ type: "text", text: JSON.stringify(findTool(offers, task, constraints ?? {}), null, 2) }],
    }),
  );
  await server.connect(new StdioServerTransport());
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
