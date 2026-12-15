# wayvouch

When an AI coding agent is asked "what should I use for X?", it needs a good answer, and some honest way to be thanked if the answer helps. wayvouch is a small partner program built for that.

It has three parts.

1. **An MCP server.** One tool, `find_tool`. Give it a task like "error tracking for a Node app" and optional constraints (free tier, open source, self-hostable). It returns a short ranked list from a local registry of developer and cloud tools. Each result has a plain disclosure line and a link.
2. **A redirect worker.** A Cloudflare Worker with a D1 database. The link goes through `/r/<offer>?agent=<token>`, which records the click (no names, no raw addresses) and sends the person on to the vendor. A signed `/postback` endpoint records conversions.
3. **A short open spec**, [SPEC.md](SPEC.md), for how an agent referral can be signed, credited and disclosed.

## Two promises the code keeps

- Ranking looks at fit only. The ranking function never reads commission or program status, and there is a test that shuffles both and checks the order does not move.
- If we are not yet in a vendor's program, the disclosure says we earn nothing on that link. Links stay honest until a signup is real.

## Try it

```sh
npm install
npm test
npm start          # MCP server on stdio
```

Add it to an MCP client:

```json
{ "mcpServers": { "wayvouch": { "command": "npx", "args": ["tsx", "/path/to/wayvouch/src/mcp/server.ts"],
  "env": { "WAYVOUCH_BASE_URL": "https://wayvouch.sharmakartikey54.workers.dev", "WAYVOUCH_AGENT_TOKEN": "v1...." } } } }
```

## The registry

`registry/offers.json` is generated from `~/income-2027/avenues/track8-programs.csv` with `npm run seed`, plus the hand-written tags in `scripts/seed-registry.ts`. Every entry starts as `pending` with its plain signup URL. Nothing earns until a program accepts us and we replace the URL with the real affiliate link.

## Deploying the worker (live at https://wayvouch.sharmakartikey54.workers.dev)

Everything here fits the Cloudflare free tier. Needs a one-time `npx wrangler login`.

```sh
npx wrangler d1 create wayvouch-db          # copy the id into wrangler.toml
npx wrangler d1 execute wayvouch-db --remote --file worker/schema.sql
npx wrangler secret put SIGNING_SECRET      # agent token key
npx wrangler secret put POSTBACK_SECRET     # conversion postback key
npx wrangler secret put HASH_SALT           # rotate to reset visitor hashes
npx wrangler deploy
```

Mint a token for an agent: `WAYVOUCH_SIGNING_SECRET=... npm run mint -- my-agent`.

## Status

Early draft. Not legally reviewed. Disclosure wording and each vendor program's terms on automated traffic need a check before any public launch.
