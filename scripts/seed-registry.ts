// Builds registry/offers.json from the programs CSV plus the hand-written tags below.
// Usage: npm run seed [-- path/to/programs.csv]
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";

type Meta = { name: string; summary: string; tags: string[]; traits?: { free_tier?: boolean; open_source?: boolean; self_hostable?: boolean } };

// Keyed by the lowercase first word(s) of the CSV name.
const META: Record<string, Meta> = {
  digitalocean: { name: "DigitalOcean", summary: "Simple cloud servers, managed Kubernetes and managed databases.", tags: ["cloud hosting", "vps", "kubernetes", "managed database", "droplet", "servers", "object storage"] },
  cloudways: { name: "Cloudways", summary: "Managed cloud hosting for PHP and WordPress sites on top of major clouds.", tags: ["managed hosting", "wordpress", "php", "cloud hosting"] },
  railway: { name: "Railway", summary: "Deploy apps and databases from a repo with little setup.", tags: ["app hosting", "deploy", "paas", "database", "backend hosting"], traits: { free_tier: true } },
  netlify: { name: "Netlify", summary: "Hosting and CI for static and frontend sites with serverless functions.", tags: ["frontend hosting", "static site", "deploy", "jamstack", "serverless functions"], traits: { free_tier: true } },
  n8n: { name: "n8n", summary: "Workflow automation you can self-host or use in the cloud.", tags: ["workflow automation", "integrations", "no-code", "automation"], traits: { free_tier: true, self_hostable: true } },
  kinsta: { name: "Kinsta", summary: "Managed WordPress and app hosting on Google Cloud.", tags: ["managed hosting", "wordpress", "application hosting", "database hosting"] },
  postmark: { name: "Postmark", summary: "Transactional email with fast delivery and clear logs.", tags: ["transactional email", "email api", "smtp", "email delivery"], traits: { free_tier: true } },
  "bunny.net": { name: "bunny.net", summary: "CDN, edge storage and DNS with simple pricing.", tags: ["cdn", "edge storage", "dns", "video streaming", "object storage"] },
  contabo: { name: "Contabo", summary: "Low-cost virtual and dedicated servers.", tags: ["vps", "cheap hosting", "dedicated server", "cloud hosting", "object storage"] },
  uptimerobot: { name: "UptimeRobot", summary: "Uptime and status monitoring with a free plan.", tags: ["uptime monitoring", "monitoring", "status page", "alerting"], traits: { free_tier: true } },
  hostinger: { name: "Hostinger", summary: "Budget web hosting and VPS.", tags: ["web hosting", "vps", "wordpress", "cheap hosting"] },
  zapier: { name: "Zapier", summary: "No-code automation across thousands of apps.", tags: ["workflow automation", "integrations", "no-code", "automation"], traits: { free_tier: true } },
  vercel: { name: "Vercel", summary: "Frontend cloud for Next.js and other web frameworks.", tags: ["frontend hosting", "nextjs", "deploy", "serverless functions", "edge"], traits: { free_tier: true } },
  webflow: { name: "Webflow", summary: "Visual website builder with hosting and a CMS.", tags: ["website builder", "no-code", "cms", "marketing site"], traits: { free_tier: true } },
  "wp engine": { name: "WP Engine", summary: "Managed WordPress hosting.", tags: ["managed hosting", "wordpress", "web hosting"] },
  scalahosting: { name: "ScalaHosting", summary: "Managed VPS and cloud hosting.", tags: ["vps", "managed hosting", "web hosting", "cloud hosting"] },
  hostwinds: { name: "Hostwinds", summary: "VPS, dedicated and shared hosting.", tags: ["vps", "dedicated server", "web hosting"] },
  ionos: { name: "IONOS", summary: "Domains, web hosting and cloud servers.", tags: ["domains", "web hosting", "vps", "cloud hosting"] },
  mailersend: { name: "MailerSend", summary: "Transactional email and SMS API.", tags: ["transactional email", "email api", "smtp", "sms"], traits: { free_tier: true } },
  mailtrap: { name: "Mailtrap", summary: "Email testing sandbox and sending API.", tags: ["email testing", "transactional email", "email api", "smtp", "sandbox"], traits: { free_tier: true } },
  atatus: { name: "Atatus", summary: "Application performance monitoring, logs and tracing.", tags: ["apm", "monitoring", "log management", "tracing", "observability"], traits: { free_tier: true } },
  namecheap: { name: "Namecheap", summary: "Domains, DNS and hosting.", tags: ["domains", "dns", "web hosting", "ssl"] },
  notion: { name: "Notion", summary: "Docs, wikis and project tracking in one workspace.", tags: ["documentation", "wiki", "project management", "notes"], traits: { free_tier: true } },
  mongodb: { name: "MongoDB", summary: "Document database with a managed cloud service (Atlas).", tags: ["document database", "database", "nosql", "managed database"], traits: { free_tier: true, self_hostable: true } },
  vultr: { name: "Vultr", summary: "Cloud compute, bare metal and managed Kubernetes in many regions.", tags: ["cloud hosting", "vps", "kubernetes", "bare metal", "gpu"] },
  "fly.io": { name: "Fly.io", summary: "Run containers close to users on a global network.", tags: ["app hosting", "containers", "deploy", "edge", "global deployment"] },
  "akamai/linode": { name: "Akamai Cloud (Linode)", summary: "Straightforward cloud compute, storage and Kubernetes.", tags: ["cloud hosting", "vps", "kubernetes", "object storage"] },
  "hetzner": { name: "Hetzner Cloud", summary: "Low-cost cloud servers and dedicated hardware, mostly in Europe.", tags: ["cloud hosting", "vps", "cheap hosting", "dedicated server", "kubernetes"] },
  retool: { name: "Retool", summary: "Build internal tools and admin panels quickly on top of your data.", tags: ["internal tools", "admin panel", "low-code", "dashboards"], traits: { free_tier: true } },
  neon: { name: "Neon", summary: "Serverless Postgres with branching.", tags: ["postgres", "database", "serverless database", "managed database", "branching"], traits: { free_tier: true } },
  firecrawl: { name: "Firecrawl", summary: "Web crawling and scraping API that returns clean data for LLMs.", tags: ["web scraping", "crawling", "llm data", "api", "ai agents"], traits: { free_tier: true, open_source: true } },
  runpod: { name: "Runpod", summary: "On-demand GPU pods and serverless GPU endpoints.", tags: ["gpu cloud", "gpu", "serverless gpu", "ai inference", "ml training"] },
  "hosting.com": { name: "hosting.com", summary: "Web hosting, VPS and cloud servers (formerly A2 Hosting).", tags: ["web hosting", "vps", "cloud hosting", "wordpress"] },
  "vast.ai": { name: "Vast.ai", summary: "Marketplace for renting GPU machines by the hour.", tags: ["gpu cloud", "gpu", "cheap gpu", "ai training", "ml training"] },
  spheron: { name: "Spheron Network", summary: "GPU cloud for AI workloads.", tags: ["gpu cloud", "gpu", "ai inference", "ml training"] },
  rosehosting: { name: "RoseHosting", summary: "Managed Linux VPS hosting.", tags: ["vps", "managed hosting", "linux", "web hosting"] },
  firevps: { name: "FireVPS", summary: "Budget VPS and RDP servers.", tags: ["vps", "cheap hosting", "rdp", "servers"] },
  softshellweb: { name: "SoftShellWeb", summary: "VPS and cloud hosting.", tags: ["vps", "cloud hosting", "cheap hosting"] },
  ramnode: { name: "RamNode", summary: "Low-cost VPS hosting.", tags: ["vps", "cheap hosting", "servers"] },
  appwrite: { name: "Appwrite Cloud", summary: "Open-source backend with auth, database, storage and functions.", tags: ["backend as a service", "auth", "database", "serverless functions", "storage"], traits: { free_tier: true, open_source: true, self_hostable: true } },
  instatus: { name: "Instatus", summary: "Hosted status pages and incident communication.", tags: ["status page", "incident management", "uptime", "monitoring"], traits: { free_tier: true } },
  uptimia: { name: "Uptimia", summary: "Website uptime and performance monitoring.", tags: ["uptime monitoring", "monitoring", "alerting", "website performance"] },
  "novita ai": { name: "Novita AI", summary: "GPU cloud and inference API for open models.", tags: ["ai inference", "gpu cloud", "llm api", "serverless gpu"] },
  rapidnative: { name: "RapidNative", summary: "Generate React Native mobile apps from prompts.", tags: ["ai app builder", "react native", "mobile app", "prototyping"] },
  "julius ai": { name: "Julius AI", summary: "AI assistant for analysing data, spreadsheets and charts.", tags: ["data analysis", "ai assistant", "charts", "spreadsheets"] },
};

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n") { row.push(f); rows.push(row); row = []; f = ""; }
    else if (c !== "\r") f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const [h, ...rest] = rows;
  return rest.filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] ?? ""])));
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const csvPath = process.argv[2] ?? resolve(homedir(), "income-2027/avenues/track8-programs.csv");
const rows = parseCsv(readFileSync(csvPath, "utf8"));
const keys = Object.keys(META).sort((a, b) => b.length - a.length);

const offers = rows.map((r) => {
  const n = r.name.toLowerCase();
  const key = keys.find((k) => n.startsWith(k) || n.includes(k));
  if (!key) throw new Error(`no metadata for CSV row: ${r.name}`);
  const m = META[key];
  return {
    id: slug(m.name),
    name: m.name,
    summary: m.summary,
    tags: m.tags,
    traits: m.traits ?? {},
    affiliate_url: r.affiliate_link || r.signup_url,
    affiliate_status: (r.affiliate_link ? "active" : "pending") as "active" | "pending",
    commission_note: r.commission_terms,
  };
});
const ids = new Set(offers.map((o) => o.id));
if (ids.size !== offers.length) throw new Error("duplicate offer ids");
writeFileSync(resolve(import.meta.dirname, "../registry/offers.json"), JSON.stringify({ generated_from: "track8-programs.csv", offers }, null, 2) + "\n");
console.log(`wrote ${offers.length} offers`);
