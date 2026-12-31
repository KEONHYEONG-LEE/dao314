"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const categories = [
  { id: "all", label: "주요뉴스", enLabel: "Top News" },
  { id: "mainnet", label: "메인넷", enLabel: "Mainnet" },
  { id: "node", label: "노드", enLabel: "Node" },
  { id: "mining", label: "채굴", enLabel: "Mining" },
  { id: "wallet", label: "지갑", enLabel: "Wallet" },
  { id: "browser", label: "브라우저", enLabel: "Browser" },
  { id: "roadmap", label: "로드맵", enLabel: "Roadmap" },
  { id: "whitepaper", label: "백서", enLabel: "Whitepaper" },
  { id: "community", label: "커뮤니티", enLabel: "Community" },
  { id: "commerce", label: "커머스", enLabel: "Commerce" },
  { id: "kyc", label: "KYC", enLabel: "KYC" },
  { id: "developer", label: "개발자", enLabel: "Developers" },
  { id: "ecosystem", label: "부동산", enLabel: "Real Estate" },
  { id: "outlook", label: "전망시세", enLabel: "Price Outlook" },
  { id: "price", label: "가격", enLabel: "Price" },
  { id: "security", label: "보안", enLabel: "Security" },
  { id: "legal", label: "관련법규", enLabel: "Regulations" },
] as const;

interface CategoryTabsProps {
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  language?: string;
}

function readSavedLanguage(): string {
  try {
    return localStorage.getItem("language") || "en";
  } catch {
    return "en";
  }
}

export function CategoryTabs({
  selectedCategory,
  onCategoryChange,
  language,
}: CategoryTabsProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);
  const [currentLang, setCurrentLang] = useState<string>(language || "en");

  useEffect(() => {
    if (language) {
      setCurrentLang(language);
      return;
    }

    setCurrentLang(readSavedLanguage());

    const handleStorageChange = () => {
      setCurrentLang(readSavedLanguage());
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [language]);

  const handleScroll = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;

    const { scrollLeft, scrollWidth, clientWidth } = container;
    setShowLeftArrow(scrollLeft > 10);
    setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 10);
  }, []);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const activeTab = container.querySelector(
      `[data-id="${selectedCategory}"]`
    ) as HTMLElement | null;

    if (activeTab) {
      const targetScrollLeft =
        activeTab.offsetLeft -
        container.offsetWidth / 2 +
        activeTab.offsetWidth / 2;
      container.scrollTo({ left: targetScrollLeft, behavior: "smooth" });
    }

    const frame = requestAnimationFrame(handleScroll);
    return () => cancelAnimationFrame(frame);
  }, [selectedCategory, handleScroll]);

  const scroll = (direction: "left" | "right") => {
    const container = scrollRef.current;
    if (!container) return;

    const scrollAmount = 240;
    container.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    handleScroll();
    window.addEventListener("resize", handleScroll);
    return () => window.removeEventListener("resize", handleScroll);
  }, [handleScroll]);

  return (
    <div className="w-full bg-[#0f172a]/95 backdrop-blur-xl border-b border-white/[0.05] shadow-2xl">
      <div className="mx-auto max-w-7xl relative px-2">
        {showLeftArrow && (
          <div className="absolute left-0 top-0 bottom-0 w-14 z-10 flex items-center justify-start bg-gradient-to-r from-[#0f172a] via-[#0f172a]/80 to-transparent pointer-events-none">
            <button
              type="button"
              onClick={() => scroll("left")}
              aria-label="왼쪽 카테고리 이동"
              className="pointer-events-auto ml-1 w-7 h-7 flex items-center justify-center bg-slate-800/90 border border-slate-700/50 rounded-full text-white shadow-xl"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        )}

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex gap-1.5 py-3.5 px-1 overflow-x-auto no-scrollbar scroll-smooth notranslate"
        >
          {categories.map((category) => (
            <button
              type="button"
              key={category.id}
              data-id={category.id}
              onClick={() => onCategoryChange(category.id)}
              translate="no"
              className={`px-4 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all duration-300 border ${
                selectedCategory === category.id
                  ? "bg-blue-600 text-white border-blue-400 shadow-[0_0_12px_rgba(37,99,235,0.4)]"
                  : "bg-slate-800/40 text-slate-400 border-white/[0.05] hover:border-slate-600"
              }`}
            >
              {currentLang === "en" ? category.enLabel : category.label}
            </button>
          ))}
        </div>

        {showRightArrow && (
          <div className="absolute right-0 top-0 bottom-0 w-14 z-10 flex items-center justify-end bg-gradient-to-l from-[#0f172a] via-[#0f172a]/80 to-transparent pointer-events-none">
            <button
              type="button"
              onClick={() => scroll("right")}
              aria-label="오른쪽 카테고리 이동"
              className="pointer-events-auto mr-1 w-7 h-7 flex items-center justify-center bg-slate-800/90 border border-slate-700/50 rounded-full text-white shadow-xl"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
