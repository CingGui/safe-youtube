import { CategoryGrid } from "@/components/CategoryGrid";
import Link from "next/link";
import { SearchForm } from "@/components/SearchForm";
import { StickyTopNav } from "@/components/StickyTopNav";
import { VideoCard } from "@/components/VideoCard";
import { getSiteConfig } from "@/lib/config";
import { getChannelReferences, getFeaturedVideos } from "@/lib/youtube";

export default async function HomePage() {
  const config = await getSiteConfig();
  const featuredVideos = await getFeaturedVideos(config.featuredVideos);
  // 首页不再实时抓取 YouTube 频道信息：76 个频道并行拉取会耗尽
  // Workers 免费版 CPU，导致首页间歇性 500。只用配置文件里的
  // handle/名称在本地渲染，头像用首字母兜底；点进频道后再搜视频。
  const featuredChannels = getChannelReferences(config.featuredChannels);
  const allowSearching = config.simpleSettings.allowSearching;
  const modeLabel =
    config.mode === "allowlist" ? "白名单模式" : "黑名单模式";

  return (
    <main className="shell">
      <StickyTopNav showBack={false} />

      <section className="hero">
        <div className="hero__copy">
          <h1>{config.siteTitle}</h1>
          {allowSearching ? <SearchForm /> : null}
        </div>
      </section>

      {config.categories.length > 0 ? (
        <section className="section">
          <CategoryGrid categories={config.categories} />
        </section>
      ) : null}

      <section className="section section--split">
        <div className="section__heading">
          <h2>信任频道</h2>
        </div>

        {featuredChannels.length > 0 ? (
          <div className="channel-grid">
            {featuredChannels.map((channel) => (
              <Link
                key={channel.raw}
                className="channel-card"
                href={`/search?q=${encodeURIComponent(channel.searchQuery)}&guided=1`}
              >
                <div className="channel-card__top">
                  {channel.thumbnailUrl ? (
                    <div className="channel-card__avatar">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        alt=""
                        className="channel-card__avatar-image"
                        height={68}
                        loading="lazy"
                        src={channel.thumbnailUrl}
                        width={68}
                      />
                    </div>
                  ) : (
                    <div className="channel-card__avatar channel-card__avatar--fallback">
                      {channel.label
                        .trim()
                        .replace(/^@/, "")
                        .charAt(0)
                        .toUpperCase() || "C"}
                    </div>
                  )}

                  <div className="channel-card__copy">
                    <span className="channel-card__badge">频道</span>
                    <strong>{channel.label}</strong>
                    <span>搜索这个频道的视频</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-card">
            <h3>还没有推荐频道</h3>
            <p>
              请编辑 <code>safe-youtube.config.jsonc</code>，在{" "}
              <code>featuredChannels</code> 里添加频道。
            </p>
          </div>
        )}
      </section>

      <section className="section">
        <div className="section__heading">
          <h2>推荐视频</h2>
        </div>

        {featuredVideos.length > 0 ? (
          <div className="video-grid">
            {featuredVideos.map((video) => (
              <VideoCard key={video.videoId} data={video} />
            ))}
          </div>
        ) : (
          <div className="empty-card">
            <h3>还没有推荐视频</h3>
            <p>
              在 <code>featuredVideos</code> 里添加完整视频链接，即可定制首页。
            </p>
          </div>
        )}
      </section>

      <footer
        style={{
          marginTop: "2.5rem",
          color: "var(--muted)",
          fontSize: "0.72rem",
          opacity: 0.8,
          textAlign: "center",
        }}
      >
        模式：{modeLabel}
      </footer>
    </main>
  );
}
