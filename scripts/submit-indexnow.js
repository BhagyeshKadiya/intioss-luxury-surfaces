const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");

const HOST = "intioss.com";
const KEY = "8f4c2a9e7b1d4e6f9a3c5b8d2e1f4a7c";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const SITEMAP_URL = `https://${HOST}/sitemap.xml`;
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/IndexNow";

async function main() {
  const smRes = await fetch(SITEMAP_URL);
  if (!smRes.ok) {
    throw new Error(`Failed to fetch sitemap (${smRes.status})`);
  }
  const xml = await smRes.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
    m[1].trim()
  );

  const urlList = Array.from(
    new Set([
      ...locs,
      `https://${HOST}/llms.txt`,
      `https://${HOST}/llms-full.txt`,
    ])
  );

  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  };

  console.log(`Submitting ${urlList.length} URLs to IndexNow...`);
  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });

  const bodyText = await res.text();
  console.log(`IndexNow response: HTTP ${res.status} ${res.statusText}`);
  if (bodyText) {
    console.log(`Body: ${bodyText}`);
  }

  if (res.status !== 200 && res.status !== 202) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
