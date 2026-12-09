import type { Metadata } from "next";
import { StickyTopNav } from "@/components/StickyTopNav";
import otherLinks from "@/lib/other-links.json";

export const metadata: Metadata = {
  title: "其他",
};

const PLATFORM_ORDER = ["哔哩哔哩", "抖音", "快手", "小红书"];

interface OtherLink {
  platform: string;
  title: string;
  url: string;
  note?: string;
}

export default function OtherPage() {
  const links = ((otherLinks as { links?: OtherLink[] }).links ?? []).filter(
    (link) => link.url && link.title,
  );
  const groups = PLATFORM_ORDER.map((platform) => ({
    platform,
    items: links.filter((link) => link.platform === platform),
  })).filter((group) => group.items.length > 0);
  const extra = links.filter((link) => !PLATFORM_ORDER.includes(link.platform));

  if (extra.length > 0) {
    groups.push({ platform: "其他平台", items: extra });
  }

  return (
    <main className="shell shell--compact">
      <StickyTopNav showBack={false} />

      <section className="hero">
        <div className="hero__copy">
          <h1>其他</h1>
          <p>
            这里是站外视频链接，点开会在新窗口播放，不在站内播放，也不受白名单和防切换管控。
          </p>
        </div>
      </section>

      {groups.length > 0 ? (
        groups.map((group) => (
          <section className="section" key={group.platform}>
            <div className="section__heading">
              <h2>{group.platform}</h2>
            </div>

            <div className="channel-grid">
              {group.items.map((link) => (
                <a
                  key={link.url}
                  className="channel-card"
                  href={link.url}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <div className="channel-card__top">
                    <div className="channel-card__avatar channel-card__avatar--fallback">
                      {link.platform.trim().charAt(0) || "其"}
                    </div>

                    <div className="channel-card__copy">
                      <span className="channel-card__badge">
                        {link.platform}
                      </span>
                      <strong>{link.title}</strong>
                      <span>
                        {link.note ? `${link.note} · ` : ""}
                        新窗口打开
                      </span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </section>
        ))
      ) : (
        <div className="empty-card">
          <h3>还没有收录外链</h3>
          <p>发视频分享链接给我，我来加到这里。</p>
        </div>
      )}
    </main>
  );
}
