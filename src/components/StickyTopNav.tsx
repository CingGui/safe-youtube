"use client";

import Link from "next/link";

interface StickyTopNavProps {
  backHref?: string;
  showBack?: boolean;
}

export function StickyTopNav({
  backHref = "/",
  showBack = true,
}: StickyTopNavProps) {
  return (
    <nav aria-label="快捷导航" className="sticky-nav">
      {showBack ? (
        <Link
          aria-label="返回"
          className="sticky-nav__button sticky-nav__button--back"
          href={backHref}
        >
          <svg aria-hidden="true" className="sticky-nav__icon" viewBox="0 0 24 24">
            <path
              d="M14.5 5.5L8 12l6.5 6.5"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.2"
            />
            <path
              d="M8.5 12h8"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.2"
            />
          </svg>
          <span>返回</span>
        </Link>
      ) : null}

      <Link
        aria-label="回首页"
        className="sticky-nav__button sticky-nav__button--home"
        href="/"
      >
        <svg aria-hidden="true" className="sticky-nav__icon" viewBox="0 0 24 24">
          <path
            d="M4 11.5L12 5l8 6.5"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.2"
          />
          <path
            d="M6.5 10.5V19h11v-8.5"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.2"
          />
          <path
            d="M10 19v-4.5h4V19"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.2"
          />
        </svg>
        <span>首页</span>
      </Link>

      <Link
        aria-label="其他视频"
        className="sticky-nav__button sticky-nav__button--back"
        href="/other"
      >
        <svg aria-hidden="true" className="sticky-nav__icon" viewBox="0 0 24 24">
          <path
            d="M4 4h7v7H4z"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.2"
          />
          <path
            d="M13 4h7v7h-7z"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.2"
          />
          <path
            d="M4 13h7v7H4z"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.2"
          />
          <path
            d="M13 13h7v7h-7z"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.2"
          />
        </svg>
        <span>其他</span>
      </Link>
    </nav>
  );
}
