# wayvouch

When an AI coding agent is asked "what should I use for X?", it needs a good answer, and some honest way to be thanked if the answer helps. wayvouch is a small partner program built for that.

It has three parts.

1. **An MCP server.** One tool, `find_tool`. Give it a task like "error tracking for a Node app" and optional constraints (free tier, open source, self-hostable). It returns a short ranked list from a local registry of developer and cloud tools. Each result has a plain disclosure line and a link.
2. **A redirect worker.** A Cloudflare Worker with a D1 database. The link goes through `/r/<offer>?agent=<token>`, which records the click (no names, no raw addresses) and sends the person on to the vendor. A signed `/postback` endpoint records conversions.
3. **A short open spec**, [SPEC.md](SPEC.md), for how an agent referral can be signed, credited and disclosed.

## Two promises the code keeps

- Ranking looks at fit only. The ranking function never reads commission or program status, and there is a test that shuffles both and checks the order does not move.
- If we are not yet in a vendor's program, the disclosure says we earn nothing on that link. Links stay honest until a signup is real.

## Install

Needs Node 18 or newer. The package installs from the GitHub release below; an npm package is coming.

Claude Code:

```sh
claude mcp add wayvouch -- npx -y https://github.com/kartikey54/wayvouch/releases/download/v0.1.0/wayvouch-0.1.0.tgz
```

Cursor (`~/.cursor/mcp.json`) or Claude Desktop (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "wayvouch": { "command": "npx", "args": ["-y", "https://github.com/kartikey54/wayvouch/releases/download/v0.1.0/wayvouch-0.1.0.tgz"] }
  }
}
```

Optional environment variables: `WAYVOUCH_BASE_URL` (redirect worker, defaults to the public one), `WAYVOUCH_AGENT_TOKEN` (a signed token that credits your agent), `WAYVOUCH_REGISTRY` (path to your own offers file).

## Disclosure

- Results are ranked by fit to the task. The ranking code never reads commission or program status, and a test checks that.
- Some links are affiliate links. If you sign up through one, the maintainer may earn a commission at no cost to you.
- Every result carries a disclosure line saying whether the link earns a commission. Please show it to the user next to the link.
- If we are not in a vendor's program yet, the line says we earn nothing on that link.

## Develop

```sh
git clone https://github.com/kartikey54/wayvouch && cd wayvouch
npm install
npm test
npm run build
npm start          # MCP server on stdio
```

## The registry

`registry/offers.json` holds the offers, with hand-written tags in `scripts/seed-registry.ts`. An entry is `pending` with a plain signup URL until a vendor program accepts us, then it carries the real affiliate link and is marked `active`.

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

Early and small. Not legally reviewed. Disclosure wording and each vendor program's terms on automated traffic are still being checked. MIT licensed.
