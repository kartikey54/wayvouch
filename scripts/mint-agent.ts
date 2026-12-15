// Usage: WAYVOUCH_SIGNING_SECRET=... npm run mint -- my-agent-id
import { signAgentId } from "../src/core/sign.js";

const secret = process.env.WAYVOUCH_SIGNING_SECRET;
const id = process.argv[2];
if (!secret || !id) {
  console.error("Set WAYVOUCH_SIGNING_SECRET and pass an agent id.");
  process.exit(1);
}
console.log(await signAgentId(id, secret));
