# Agent Referral Attribution (draft 0.1)

A small, open draft for crediting an AI agent when it recommends a developer tool and the user later signs up or pays. It sits beside agent checkout protocols, which today carry no referral field. Comments and changes are welcome. Nothing here is final.

## Goals

1. Credit the agent or MCP server that made a recommendation.
2. Make paid relationships visible to the user at the moment of the recommendation.
3. Keep personal data out of the loop.
4. Work over plain HTTP, so any vendor or network can adopt it without new infrastructure.

## Parties

- **Agent**: the assistant or MCP server that recommends.
- **Referrer service**: issues agent IDs, serves tracked links, records clicks.
- **Vendor or network**: owns the program and pays the commission.

## 1. Agent ID and signing

An agent token is `v1.<agent_id>.<sig>`.

- `agent_id`: 3 to 64 characters from `[a-zA-Z0-9_-]`. It is a pseudonym chosen at registration, never a person's name or email.
- `sig`: the first 32 characters of base64url(HMAC-SHA256(secret, `v1.` + agent_id)).
- The referrer service holds `secret`. Agents hold only their finished token. Verification is constant-time. A token that fails verification is treated as anonymous, and the click is still recorded without an agent.
- Rotating the secret invalidates all tokens. A future version may add a key id.

## 2. Tracked link

`GET /r/<offer_id>?agent=<token>`

The service creates a random `click_id` (96 bits, hex), stores the click, and answers with a 302 to the vendor URL, filling a `{click_id}` placeholder where the vendor accepts a sub-id. Clicks store: click id, time, offer, verified agent id (or null), and a salted daily hash of address and user agent for duplicate detection. No raw address is stored.

## 3. Conversion postback

`POST /postback` (form encoded) or `GET` with the same query fields.

| field | rule |
| --- | --- |
| `click_id` | 24 hex characters, must match a stored click |
| `event` | lowercase letters and underscores, for example `signup`, `paid` |
| `amount_cents` | non-negative integer, commission-eligible revenue or the commission, as agreed with the vendor |
| `currency` | ISO 4217 code |
| `sig` | base64url(HMAC-SHA256(postback_secret, `pb1\|click_id\|event\|amount_cents\|CURRENCY`)) |

The pair (`click_id`, `event`) is unique, so a retried postback is safe. Bad signatures return 401 and write nothing.

## 4. Disclosure

Every recommendation that carries a tracked link must include a plain-language disclosure shown to the user next to the link. Minimum content:

1. That the referrer may earn a commission if the user signs up through the link, or, if no program is active yet, that it does not.
2. That ordering is based on fit to the user's task and not on commission.

Reference wording: "Disclosure: <referrer> may earn a commission if you sign up through this link. Results are ranked by fit to your task, not by commission."

Agents must not strip or hide the disclosure. In the United States, FTC endorsement guidance expects clear disclosure of material connections. This draft is not legal advice and has not had a legal review.

## 5. Ranking rule

A conforming referrer must not use commission, payout or program status as an input to ordering. Ties are broken by a neutral key such as name. The reference implementation has a test for this.

## 6. Privacy

No names, emails or raw network addresses in click or postback records. Hashes use a secret salt and rotate daily. Retention should be the shortest period a vendor's payout window allows.

## 7. Open questions

- Key ids and per-agent keys instead of one service secret.
- A standard header for agents that browse on a user's behalf, so vendors can tell agent traffic from bots. Several programs restrict automated traffic, so vendors should be told up front.
- How to express multi-touch or competing credit between two agents.
- A field in agent checkout protocols that carries `click_id` through to the order.
