"use client";

import { useState } from "react";
import JSON5 from "json5";

interface ParsedJsoncError {
  message: string;
  line?: number;
  column?: number;
  lineText?: string;
  hints: string[];
}

function getErrorHints(message: string): string[] {
  const normalizedMessage = message.toLowerCase();

  if (
    normalizedMessage.includes("invalid character") &&
    (normalizedMessage.includes("}") || normalizedMessage.includes("]"))
  ) {
    return [
      "请看报错行的上一行，冒号后面可能少了一个值。",
      "检查是否有多余的逗号或没写完的列表项。",
    ];
  }

  if (normalizedMessage.includes("invalid character ','")) {
    return [
      "可能有两个连续的逗号，或者本该写值的地方写了逗号。",
      "请检查这一行之前和这一行本身的条目。",
    ];
  }

  if (normalizedMessage.includes("invalid end of input")) {
    return [
      "结尾附近可能少了一个右大括号 `}` 或右方括号 `]`。",
    ];
  }

  if (normalizedMessage.includes("invalid identifier character")) {
    return [
      "键名可能有多余的标点或少了引号。",
      "请检查报错行列附近的字符。",
    ];
  }

  return [
    "请先检查报错的那一行。",
    "检查附近是否有缺失的逗号、引号或没写完的大括号。",
  ];
}

function parseErrorDetails(input: string, error: unknown): ParsedJsoncError {
  const fallbackMessage =
    error instanceof Error ? error.message : "未知的 JSONC 解析错误。";
  const message = fallbackMessage.replace(/^JSON5:\s*/, "");
  const match = message.match(/at (\d+):(\d+)$/);
  const line = match ? Number.parseInt(match[1], 10) : undefined;
  const column = match ? Number.parseInt(match[2], 10) : undefined;
  const cleanedMessage = message.replace(/\s+at \d+:\d+$/, "");
  const lineText =
    line && line > 0 ? input.split("\n")[line - 1]?.replace(/\t/g, "  ") : undefined;

  return {
    message: cleanedMessage,
    line,
    column,
    lineText,
    hints: getErrorHints(cleanedMessage),
  };
}

function isSimpleFlag(value: unknown): boolean {
  if (typeof value === "boolean") {
    return true;
  }

  if (typeof value === "number") {
    return value === 0 || value === 1;
  }

  if (typeof value === "string") {
    return ["0", "1", "false", "true", "no", "yes", "off", "on"].includes(
      value.trim().toLowerCase(),
    );
  }

  return false;
}

function readSimpleFlag(value: unknown): boolean | undefined {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    if (value === 1) {
      return true;
    }

    if (value === 0) {
      return false;
    }
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();

    if (["1", "true", "yes", "on"].includes(normalized)) {
      return true;
    }

    if (["0", "false", "no", "off"].includes(normalized)) {
      return false;
    }
  }

  return undefined;
}

function getConfigWarnings(parsed: unknown): string[] {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return [
      "最外层应该是一个用 `{` 和 `}` 包起来的对象。",
    ];
  }

  const config = parsed as {
    simpleSettings?: unknown;
    mode?: unknown;
    categories?: unknown;
    featuredVideos?: unknown;
    featuredChannels?: unknown;
    watchSuggestions?: unknown;
    blockedWords?: unknown;
    allowedChannels?: unknown;
    allowedVideos?: unknown;
    watchExperience?: unknown;
    videoSwitchingControl?: unknown;
  };
  const warnings: string[] = [];

  if (
    config.simpleSettings !== undefined &&
    (!config.simpleSettings ||
      typeof config.simpleSettings !== "object" ||
      Array.isArray(config.simpleSettings))
  ) {
    warnings.push("`simpleSettings` 应该是一个用 `{` 和 `}` 包起来的对象。");
  }

  if (
    config.simpleSettings &&
    typeof config.simpleSettings === "object" &&
    !Array.isArray(config.simpleSettings)
  ) {
    const simpleSettings = config.simpleSettings as {
      allowSearching?: unknown;
      allowOnlyApprovedChannels?: unknown;
      allowOnlyApprovedVideos?: unknown;
      slowDownFastSwitching?: unknown;
    };

    for (const key of [
      "allowSearching",
      "allowOnlyApprovedChannels",
      "allowOnlyApprovedVideos",
      "slowDownFastSwitching",
    ] as const) {
      const value = simpleSettings[key];

      if (value !== undefined && !isSimpleFlag(value)) {
        warnings.push(
          `\`simpleSettings.${key}\` 应该是 \`1\` 或 \`0\`（也可以是 \`true\` / \`false\`）。`,
        );
      }
    }

    if (
      readSimpleFlag(simpleSettings.allowOnlyApprovedChannels) === true &&
      (!Array.isArray(config.allowedChannels) || config.allowedChannels.length === 0)
    ) {
      warnings.push(
        "已开启“仅限批准的频道”，但 `allowedChannels` 是空的。",
      );
    }

    if (
      readSimpleFlag(simpleSettings.allowOnlyApprovedVideos) === true &&
      (!Array.isArray(config.allowedVideos) || config.allowedVideos.length === 0)
    ) {
      warnings.push(
        "已开启“仅限批准的视频”，但 `allowedVideos` 是空的。",
      );
    }
  }

  if (config.mode && config.mode !== "blocklist" && config.mode !== "allowlist") {
    warnings.push('`mode` 通常应该是 `"blocklist"` 或 `"allowlist"`。');
  }

  if (config.categories && !Array.isArray(config.categories)) {
    warnings.push(
      "`categories` 应该是由 `{ label, searchFor }` 组成的列表。",
    );
  }

  if (Array.isArray(config.categories)) {
    const hasBrokenCategory = config.categories.some((item) => {
      if (!item || typeof item !== "object") {
        return true;
      }

      const category = item as {
        label?: unknown;
        searchFor?: unknown;
        query?: unknown;
      };

      return (
        typeof category.label !== "string" ||
        (typeof category.searchFor !== "string" &&
          typeof category.query !== "string")
      );
    });

    if (hasBrokenCategory) {
      warnings.push(
        "每个 `categories` 条目应该像 `{ \"label\": \"动物\", \"searchFor\": \"animal facts for kids\" }` 这样。",
      );
    }
  }

  for (const listKey of [
    "featuredVideos",
    "featuredChannels",
    "watchSuggestions",
    "blockedWords",
    "allowedChannels",
    "allowedVideos",
  ] as const) {
    const value = config[listKey];

    if (value !== undefined && !Array.isArray(value)) {
      warnings.push(`\`${listKey}\` 应该是一个用方括号括起来的列表。`);
    }
  }

  if (
    config.watchExperience !== undefined &&
    (!config.watchExperience ||
      typeof config.watchExperience !== "object" ||
      Array.isArray(config.watchExperience))
  ) {
    warnings.push("`watchExperience` 应该是一个用 `{` 和 `}` 包起来的对象。");
  }

  if (
    config.videoSwitchingControl !== undefined &&
    (!config.videoSwitchingControl ||
      typeof config.videoSwitchingControl !== "object" ||
      Array.isArray(config.videoSwitchingControl))
  ) {
    warnings.push("`videoSwitchingControl` 应该是一个用 `{` 和 `}` 包起来的对象。");
  }

  return warnings;
}

const EXAMPLE_TEXT = `{
  // 在这里粘贴你的安全 YouTube 配置。
  "siteTitle": "Maya 的安全 YouTube",
  "topNote": "为 Maya 和 Leo 准备",
  "simpleSettings": {
    "allowSearching": 1,
    "allowOnlyApprovedChannels": 0,
    "allowOnlyApprovedVideos": 0,
    "slowDownFastSwitching": 1
  },
  "categories": [
    { "label": "🐘 动物", "searchFor": "animals for kids" },
    { "label": "🎨 画画", "searchFor": "drawing for kids" }
  ],
  "watchSuggestions": [
    "https://www.youtube.com/watch?v=VIDEO_ID_1"
  ],
  "mode": "blocklist",
  "blockedWords": ["horror", "violence", "prank"],
  "watchExperience": {
    "blockUnexpectedVideoChanges": true,
    "revealSuggestionsAfterSeconds": 5,
    "autoPlayNextSuggestion": true,
    "autoPlayNextSuggestionSeconds": 10
  }
}`;

export function JsoncChecker() {
  const [input, setInput] = useState("");
  const [error, setError] = useState<ParsedJsoncError | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [cleanedOutput, setCleanedOutput] = useState("");
  const [isValid, setIsValid] = useState(false);
  const [copyStatus, setCopyStatus] = useState("复制干净版本");
  const lineCount = input.split("\n").length;

  function runCheck() {
    setCopyStatus("复制干净版本");

    try {
      const parsed = JSON5.parse(input);
      const nextWarnings = getConfigWarnings(parsed);

      setError(null);
      setWarnings(nextWarnings);
      setCleanedOutput(`${JSON.stringify(parsed, null, 2)}\n`);
      setIsValid(true);
    } catch (nextError) {
      setError(parseErrorDetails(input, nextError));
      setWarnings([]);
      setCleanedOutput("");
      setIsValid(false);
    }
  }

  async function copyCleanVersion() {
    if (!cleanedOutput) {
      return;
    }

    try {
      await navigator.clipboard.writeText(cleanedOutput);
      setCopyStatus("已复制");
    } catch {
      setCopyStatus("复制失败");
    }
  }

  function loadExample() {
    setInput(EXAMPLE_TEXT);
    setError(null);
    setWarnings([]);
    setCleanedOutput("");
    setIsValid(false);
    setCopyStatus("复制干净版本");
  }

  function clearAll() {
    setInput("");
    setError(null);
    setWarnings([]);
    setCleanedOutput("");
    setIsValid(false);
    setCopyStatus("复制干净版本");
  }

  return (
    <section className="checker-layout">
      <div className="checker-panel card">
        <div className="checker-panel__header">
          <div>
            <h2>粘贴配置</h2>
            <p>
              粘贴 <code>safe-youtube.config.jsonc</code> 的全部内容。
            </p>
          </div>

          <div className="checker-controls">
            <button className="pill" onClick={runCheck} type="button">
              检查配置
            </button>
            <button
              className="checker-secondary-button"
              onClick={loadExample}
              type="button"
            >
              使用示例
            </button>
            <button
              className="checker-secondary-button"
              onClick={clearAll}
              type="button"
            >
              清空
            </button>
          </div>
        </div>

        <div className="checker-textarea-wrap">
          <textarea
            className="checker-textarea"
            onChange={(event) => setInput(event.target.value)}
            placeholder={EXAMPLE_TEXT}
            spellCheck={false}
            value={input}
          />
          <span className="checker-line-count">{lineCount} 行</span>
        </div>
      </div>

      <div className="checker-panel card">
        <div className="checker-panel__header">
          <div>
            <h2>检查结果</h2>
            <p>
              这里会检查 JSONC 语法和几个常见的安全 YouTube 字段。
            </p>
          </div>
        </div>

        {!input.trim() ? (
          <div className="checker-status checker-status--neutral">
            <strong>粘贴配置后开始检查。</strong>
            <p>
              如果语法有效，你会得到一份干净版本，可以粘贴回 GitHub。
            </p>
          </div>
        ) : null}

        {isValid ? (
          <div className="checker-status checker-status--success">
            <strong>语法正确。</strong>
            <p>你的 JSONC 语法解析成功。</p>
          </div>
        ) : null}

        {error ? (
          <div className="checker-status checker-status--error">
            <strong>存在语法问题。</strong>
            <p>{error.message}</p>
            {error.line && error.column ? (
              <p>
                第 {error.line} 行，第 {error.column} 列
              </p>
            ) : null}
            {error.lineText ? (
              <pre className="checker-code">{`${error.line}: ${error.lineText}`}</pre>
            ) : null}
            <ul className="checker-list">
              {error.hints.map((hint) => (
                <li key={hint}>{hint}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {warnings.length > 0 ? (
          <div className="checker-status checker-status--warning">
            <strong>语法有效，但有几处看起来不太对。</strong>
            <ul className="checker-list">
              {warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {cleanedOutput ? (
          <div className="checker-clean-output">
            <div className="checker-panel__header">
              <div>
                <h2>干净版本</h2>
                <p>
                  这里已去掉注释，但对应用来说仍然有效。
                </p>
              </div>
              <button
                className="checker-secondary-button"
                onClick={copyCleanVersion}
                type="button"
              >
                {copyStatus}
              </button>
            </div>

            <textarea
              className="checker-textarea checker-textarea--output"
              readOnly
              value={cleanedOutput}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
