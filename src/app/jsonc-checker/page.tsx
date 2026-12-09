import type { Metadata } from "next";
import { HomeButton } from "@/components/HomeButton";
import { JsoncChecker } from "@/components/JsoncChecker";

export const metadata: Metadata = {
  title: "JSONC 检查工具",
  description:
    "在这里粘贴安全 YouTube 配置，部署前检查 JSONC 语法是否正确。",
};

export default function JsoncCheckerPage() {
  return (
    <main className="shell shell--compact">
      <section className="page-banner card">
        <div>
          <span className="eyebrow">家长工具</span>
          <h1>JSONC 检查工具</h1>
          <p>
            在这里粘贴 <code>safe-youtube.config.jsonc</code>，部署前检查语法。
            如果语法有效，本页还可以给你一份去掉注释的干净版本。
          </p>
        </div>
        <div className="page-banner__actions">
          <HomeButton />
        </div>
      </section>

      <JsoncChecker />
    </main>
  );
}

