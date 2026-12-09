// 一次性抓取频道头像：把 76 个白名单频道的头像地址烘焙进
// src/lib/channel-avatars.json，首页只读这个本地文件，不再
// 在运行时去 YouTube 拉取（运行时拉取会耗尽 Workers CPU）。
// 用法：npm run fetch:avatars
// 注意：顺序抓取、带间隔和重试；个别频道抓不到时跳过，
// 那个频道首页继续显示首字母头像，网站本身不受影响。
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const generatedPath = path.join(rootDir, "src/lib/site-config.generated.json");
const outputPath = path.join(rootDir, "src/lib/channel-avatars.json");

const YOUTUBE_HEADERS = {
  "accept-language": "en-US,en;q=0.9",
  "user-agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function normalizeThumbnail(url) {
  if (!url) return "";
  if (url.startsWith("//")) return `https:${url}`;
  return url;
}

function extractMetaContent(html, attribute, value) {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(
      `<meta[^>]+${attribute}=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
      "i",
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+${attribute}=["']${escaped}["']`,
      "i",
    ),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return match[1].replace(/&amp;/g, "&");
  }
  return undefined;
}

function extractJsonBlock(html, token) {
  const tokenIndex = html.indexOf(token);
  if (tokenIndex === -1) return null;
  const firstBrace = html.indexOf("{", tokenIndex + token.length);
  if (firstBrace === -1) return null;
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let index = firstBrace; index < html.length; index += 1) {
    const character = html[index];
    if (quote) {
      if (escaped) escaped = false;
      else if (character === "\\") escaped = true;
      else if (character === quote) quote = null;
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      continue;
    }
    if (character === "{") {
      depth += 1;
      continue;
    }
    if (character === "}") {
      depth -= 1;
      if (depth === 0) return html.slice(firstBrace, index + 1);
    }
  }
  return null;
}

function findObjectByKey(node, key) {
  if (Array.isArray(node)) {
    for (const item of node) {
      const match = findObjectByKey(item, key);
      if (match) return match;
    }
    return null;
  }
  if (!node || typeof node !== "object") return null;
  const record = node;
  const directValue = record[key];
  if (directValue && typeof directValue === "object") return directValue;
  for (const value of Object.values(record)) {
    const match = findObjectByKey(value, key);
    if (match) return match;
  }
  return null;
}

function extractChannelMetadata(html) {
  let thumbnailUrl = normalizeThumbnail(
    extractMetaContent(html, "property", "og:image"),
  );
  let label = extractMetaContent(html, "property", "og:title") || "";
  try {
    const tokens = ["var ytInitialData = ", 'window["ytInitialData"] = '];
    let data = null;
    for (const token of tokens) {
      const block = extractJsonBlock(html, token);
      if (block) {
        data = JSON.parse(block);
        break;
      }
    }
    const metadata = data ? findObjectByKey(data, "channelMetadataRenderer") : null;
    if (metadata) {
      const title = typeof metadata.title === "string" ? metadata.title.trim() : "";
      const avatarThumbnails = metadata.avatar?.thumbnails ?? [];
      label = title || label;
      thumbnailUrl = normalizeThumbnail(
        avatarThumbnails.at(-1)?.url ?? avatarThumbnails[0]?.url ?? thumbnailUrl,
      );
    }
  } catch {
    // og:image 兜底已足够。
  }
  return { label: label || undefined, thumbnailUrl: thumbnailUrl || undefined };
}

async function fetchOne(handle) {
  const url = `https://www.youtube.com/@${encodeURIComponent(handle.slice(1))}`;
  let lastError = "";
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: YOUTUBE_HEADERS,
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) {
        lastError = `HTTP ${response.status}`;
        await sleep(1500);
        continue;
      }
      const meta = extractChannelMetadata(await response.text());
      if (!meta.thumbnailUrl) {
        lastError = "no thumbnail found";
        await sleep(1500);
        continue;
      }
      return meta;
    } catch (error) {
      lastError = String(error?.message ?? error);
      await sleep(1500);
    }
  }
  throw new Error(lastError);
}

const config = JSON.parse(readFileSync(generatedPath, "utf8"));
const channels = config.featuredChannels ?? [];
const avatars = {};
const failures = [];

for (let i = 0; i < channels.length; i += 1) {
  const handle = channels[i];
  try {
    const meta = await fetchOne(handle);
    avatars[handle] = meta.thumbnailUrl;
    console.log(`[${i + 1}/${channels.length}] OK ${handle} -> ${meta.thumbnailUrl}`);
  } catch (error) {
    failures.push(handle);
    console.log(`[${i + 1}/${channels.length}] FAIL ${handle}: ${error.message}`);
  }
  if (i < channels.length - 1) await sleep(1200);
}

const output = {
  _generatedAt: new Date().toISOString(),
  _generatedFrom:
    "scripts/fetch-channel-avatars.mjs — generated file, do not edit by hand. Run `npm run fetch:avatars` to refresh.",
  avatars,
};
writeFileSync(outputPath, `${JSON.stringify(output, null, 2)}\n`, "utf8");

console.log(`\nDone: ${Object.keys(avatars).length}/${channels.length} avatars saved to src/lib/channel-avatars.json`);
if (failures.length > 0) {
  console.log(`Failed (${failures.length}): ${failures.join(", ")}`);
}
