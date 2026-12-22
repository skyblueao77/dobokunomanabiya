import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sitemapPath = path.join(rootDir, 'dist', 'sitemap.xml');

export const INDEXNOW_KEY = '1ec4909f94471c30934ae3cd04c67f92';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

function main() {
  const args = process.argv.slice(2);
  const submit = args.includes('--submit');

  if (!fs.existsSync(sitemapPath)) {
    console.error('[indexnow] dist/sitemap.xml not found. Run `npm run build` first.');
    process.exit(1);
  }

  const keyFilePath = path.join(rootDir, 'dist', `${INDEXNOW_KEY}.txt`);
  if (!fs.existsSync(keyFilePath)) {
    console.error(`[indexnow] Verification file missing: ${keyFilePath}`);
    process.exit(1);
  }
  const keyFileContent = fs.readFileSync(keyFilePath, 'utf8').trim();
  if (keyFileContent !== INDEXNOW_KEY) {
    console.error('[indexnow] Verification file contents do not match expected key.');
    process.exit(1);
  }

  const sitemapXml = fs.readFileSync(sitemapPath, 'utf8');
  const urlList = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  if (urlList.length === 0) {
    console.error('[indexnow] No <loc> entries found in dist/sitemap.xml.');
    process.exit(1);
  }

  const firstUrl = new URL(urlList[0]);
  const host = firstUrl.host;
  const origin = firstUrl.origin;
  for (const rawUrl of urlList) {
    const parsed = new URL(rawUrl);
    if (parsed.host !== host) {
      console.error(`[indexnow] Cross-host URL rejected: ${rawUrl} (expected host ${host})`);
      process.exit(1);
    }
  }

  const payload = {
    host,
    key: INDEXNOW_KEY,
    keyLocation: `${origin}/${INDEXNOW_KEY}.txt`,
    urlList,
  };

  if (!submit) {
    console.log(
      `[indexnow] Dry run ready: ${urlList.length} URLs for host ${host} (keyLocation=${payload.keyLocation}). Pass --submit after deployment to POST to ${INDEXNOW_ENDPOINT}.`
    );
    return;
  }

  fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000),
  })
    .then(async (res) => {
      const body = await res.text().catch(() => '');
      if (res.status !== 200 && res.status !== 202) {
        console.error(`[indexnow] FAILED: HTTP ${res.status} ${res.statusText} ${body.slice(0, 300)}`);
        process.exit(1);
      }
      console.log(
        `[indexnow] Submitted ${urlList.length} URLs to ${INDEXNOW_ENDPOINT} (HTTP ${res.status}).`
      );
    })
    .catch((err) => {
      console.error(`[indexnow] Request error: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
