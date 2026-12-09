import { CategoryGrid } from "@/components/CategoryGrid";
import { SearchForm } from "@/components/SearchForm";
import { StickyTopNav } from "@/components/StickyTopNav";
import { VideoCard } from "@/components/VideoCard";
import { getSiteConfig } from "@/lib/config";
import { filterSearchResults, isQueryAllowed } from "@/lib/filters";
import type { SearchSummary } from "@/lib/types";
import { searchYouTube } from "@/lib/youtube";

type SearchPageProps = {
  searchParams: Promise<{
    q?: string | string[];
    guided?: string | string[];
  }>;
};

function readQueryValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return value ?? "";
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const resolvedSearchParams = await searchParams;
  const query = readQueryValue(resolvedSearchParams.q).trim();
  const guidedSearch = readQueryValue(resolvedSearchParams.guided).trim() === "1";
  const config = await getSiteConfig();
  const allowSearching = config.simpleSettings.allowSearching;

  let results = [] as Awaited<ReturnType<typeof searchYouTube>>;
  let summary: SearchSummary = {
    hiddenCount: 0,
    visibleCount: 0,
    wasQueryBlocked: false,
  };
  let errorMessage = "";

  if (query) {
    if (!allowSearching && !guidedSearch) {
      summary = {
        hiddenCount: 0,
        visibleCount: 0,
        wasQueryBlocked: true,
        queryBlockReason:
          "已关闭输入搜索，请使用主题按钮或信任频道。",
      };
    } else {
      const queryGate = isQueryAllowed(query, config);

      if (!queryGate.allowed) {
        summary = {
          hiddenCount: 0,
          visibleCount: 0,
          wasQueryBlocked: true,
          queryBlockReason: queryGate.reason,
        };
      } else {
        try {
          const rawResults = await searchYouTube(query);
          results = filterSearchResults(rawResults, config);
          summary = {
            hiddenCount: rawResults.length - results.length,
            visibleCount: results.length,
            wasQueryBlocked: false,
          };
        } catch {
          errorMessage =
            "YouTube 搜索暂时无法加载，请稍后再试。";
        }
      }
    }
  }

  return (
    <main className="shell shell--compact">
      <StickyTopNav showBack={false} />

      {allowSearching ? (
        <section className="search-toolbar card">
          <div className="search-toolbar__form">
            <SearchForm defaultValue={query} />
          </div>
        </section>
      ) : null}

      {!query ? (
        <section className="empty-card">
          <h2>先选一个主题</h2>
          <p>
            {allowSearching
              ? "使用上方的搜索框，或试试下面的推荐。"
              : "请选择家长已设置好的主题按钮或信任频道。"}
          </p>
          <CategoryGrid categories={config.categories} />
        </section>
      ) : null}

      {summary.wasQueryBlocked ? (
        <section className="empty-card">
          <h2>这次搜索已被屏蔽</h2>
          <p>{summary.queryBlockReason}</p>
        </section>
      ) : null}

      {errorMessage ? (
        <section className="empty-card">
          <h2>搜索暂时不可用</h2>
          <p>{errorMessage}</p>
        </section>
      ) : null}

      {query && !summary.wasQueryBlocked && !errorMessage ? (
        <section className="section">
          <div className="section__heading section__heading--inline">
            <div>
              <h2>“{query}”的搜索结果</h2>
              <p>
                {summary.visibleCount} 个已显示
                {summary.hiddenCount > 0
                  ? `，另有 ${summary.hiddenCount} 个被你的规则隐藏`
                  : ""}
              </p>
            </div>
          </div>

          {results.length > 0 ? (
            <div className="video-grid">
              {results.map((result) => (
                <VideoCard
                  key={result.videoId}
                  data={result}
                  guided={guidedSearch}
                  query={query}
                />
              ))}
            </div>
          ) : (
            <div className="empty-card">
              <h3>没有视频通过你的规则</h3>
              <p>
                请换个关键词试试、批准更多频道，或在{" "}
                <code>safe-youtube.config.jsonc</code> 里调整过滤模式。
              </p>
            </div>
          )}
        </section>
      ) : null}
    </main>
  );
}
