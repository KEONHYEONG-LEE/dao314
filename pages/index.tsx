"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { GpnrHeader } from "../components/gpnr-header";
import { CategoryTabs } from "../components/category-tabs";
import { CategoryNews } from "../components/category-news";
import { usePiNetworkAuthentication } from "../hooks/use-pi-network-authentication";

const CATEGORIES = [
  "all", "poll", "mainnet", "node", "mining", "wallet", "browser",
  "roadmap", "whitepaper", "community", "commerce", "kyc",
  "developer", "ecosystem", "outlook", "price", "security",
  "legal",
] as const;

type Category = (typeof CATEGORIES)[number];

interface NewsItem {
  title?: string;
}

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<Category>("all");
  const { user, isAuthenticated, isLoading, loginWithKycId, logout } =
    usePiNetworkAuthentication();

  const [inputKycId, setInputKycId] = useState("");
  const [inputError, setInputError] = useState("");
  const [isPatron, setIsPatron] = useState(false);

  const [tickerStats, setTickerStats] = useState<string[]>([
    "📢 실시간 글로벌 파이 뉴스룸 핫이슈 동기화 중입니다...",
    "📢 최신 생태계 핵심 소식 및 마이그레이션 모니터링 가동",
  ]);

  const checkPatronStatus = useCallback(() => {
    try {
      const patronStatus = localStorage.getItem("gpnr_is_donator");
      setIsPatron(patronStatus === "true");
    } catch {
      setIsPatron(false);
    }
  }, []);

  useEffect(() => {
    checkPatronStatus();
    window.addEventListener("storage", checkPatronStatus);

    let cancelled = false;

    const loadHotNewsForTicker = async () => {
      try {
        const response = await fetch("/api/fetch-news?category=all", {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const payload = await response.json();
        const list: NewsItem[] = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.items)
            ? payload.items
            : Array.isArray(payload?.data)
              ? payload.data
              : [];

        if (!cancelled && list.length > 0) {
          const cleanText = (text = "") =>
            text.replace(/<\/?[^>]+(>|$)/g, "").trim();

          const hotHeadlines = list.slice(0, 5).map((item, idx) => {
            const title = cleanText(item.title) || "제목 없음";
            return `🔥 [실시간 핫이슈 ${idx + 1}] ${title}`;
          });

          setTickerStats(hotHeadlines);
        }
      } catch (error) {
        console.error("전광판 실시간 뉴스 연동 실패:", error);
      }
    };

    loadHotNewsForTicker();
    const interval = setInterval(loadHotNewsForTicker, 10 * 60 * 1000);

    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener("storage", checkPatronStatus);
    };
  }, [checkPatronStatus]);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const touchEndRef = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.targetTouches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    touchEndRef.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const touch = e.targetTouches[0];
    touchEndRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = () => {
    if (!touchStartRef.current || !touchEndRef.current) return;

    const dx = touchStartRef.current.x - touchEndRef.current.x;
    const dy = touchStartRef.current.y - touchEndRef.current.y;
    const currentIndex = CATEGORIES.indexOf(activeCategory);

    if (
      currentIndex !== -1 &&
      Math.abs(dx) > 75 &&
      Math.abs(dx) > Math.abs(dy) * 1.5
    ) {
      if (dx > 0 && currentIndex < CATEGORIES.length - 1) {
        setActiveCategory(CATEGORIES[currentIndex + 1]);
      } else if (dx < 0 && currentIndex > 0) {
        setActiveCategory(CATEGORIES[currentIndex - 1]);
      }
    }

    touchStartRef.current = null;
    touchEndRef.current = null;
  };

  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputKycId.trim();
    if (!trimmed) {
      setInputError("KYC 인증 ID 또는 지갑 주소를 입력해 주세요.");
      return;
    }

    const success = loginWithKycId(trimmed);
    if (!success) {
      setInputError("유효하지 않은 KYC 인증 ID 또는 지갑 주소입니다.");
      return;
    }
    setInputError("");
  };

  const handleCategoryChange = (category: string) => {
    if ((CATEGORIES as readonly string[]).includes(category)) {
      setActiveCategory(category as Category);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex flex-col justify-center items-center text-slate-100">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-purple-500 mb-4" />
        <p className="text-sm font-medium tracking-wide">
          Pi Network 인증 정보 확인 중...
        </p>
      </div>
    );
  }

  const rawUsername = user?.username?.trim();
  const validUsername =
    rawUsername && rawUsername !== "undefined" && rawUsername !== "null"
      ? rawUsername
      : null;

  if (!isAuthenticated || !validUsername) {
    return (
      <div className="fixed inset-0 z-[99999] bg-[#0f172a] flex items-center justify-center p-4">
        <div className="bg-[#1e293b] border border-purple-500/40 rounded-2xl p-6 w-full max-w-md shadow-2xl text-left">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 bg-purple-600/20 rounded-xl border border-purple-500/30">
              <span className="text-xl">🔐</span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">KYC 인증 ID 로그인</h2>
              <p className="text-xs text-slate-400">
                10단계 통과 및 GPNR 앱 진입 단계
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed mb-4 bg-slate-800/80 p-3 rounded-lg border border-slate-700">
            파이 네트워크 KYC 인증 ID 또는 56자리 지갑 주소를 입력하시면 지갑이
            정상 연동되며 앱 메인에 진입합니다.
          </p>

          <form onSubmit={handleManualLogin} className="space-y-4">
            <div>
              <label
                htmlFor="kyc-id-input"
                className="block text-xs font-semibold text-purple-300 mb-1.5"
              >
                KYC 인증 ID / Wallet Address
              </label>
              <textarea
                id="kyc-id-input"
                rows={3}
                value={inputKycId}
                onChange={(e) => {
                  setInputKycId(e.target.value);
                  if (inputError) setInputError("");
                }}
                placeholder="예: GAC7XH... 또는 파이 KYC 식별자 입력"
                className="w-full bg-[#0f172a] border border-slate-700 rounded-xl p-3 text-xs text-white font-mono placeholder:text-slate-600 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all resize-none"
              />
              {inputError && (
                <p className="text-xs text-rose-400 mt-1 font-medium">
                  {inputError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-purple-900/30 transition-all duration-200 active:scale-[0.98]"
            >
              인증 확인 및 앱 진입하기
            </button>
          </form>
        </div>
      </div>
    );
  }

  const displayId =
    validUsername.length > 15
      ? `${validUsername.slice(0, 6)}...${validUsername.slice(-6)}`
      : validUsername;

  return (
    <main
      className="min-h-screen bg-[#0f172a] text-slate-100 touch-pan-y relative pb-12"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <GpnrHeader
        currentCategory={activeCategory}
        onCategoryChange={handleCategoryChange}
      />

      <div className="w-full bg-gradient-to-r from-slate-100 via-white to-slate-100 border-b border-slate-300 py-2.5 overflow-hidden sticky top-[44px] z-[55] shadow-md shadow-black/20">
        <div className="flex whitespace-nowrap gap-16 text-[12px] font-bold text-slate-900 tracking-wide compliance-marquee cursor-pointer">
          {[0, 1].map((copyIdx) => (
            <div
              key={copyIdx}
              className="flex gap-16 shrink-0 justify-around min-w-full"
            >
              {tickerStats.map((stat, idx) => (
                <span
                  key={`stat-${copyIdx}-${idx}`}
                  className="hover:text-purple-700 transition-colors"
                >
                  {stat}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="sticky top-[80px] z-50 bg-[#0f172a]/95 backdrop-blur-sm border-b border-slate-800/80">
        <CategoryTabs
          selectedCategory={activeCategory}
          onCategoryChange={handleCategoryChange}
        />
      </div>

      <div className="max-w-3xl mx-auto px-4 mt-3">
        <div className="bg-[#1e293b] border border-slate-700/60 rounded-xl p-3 flex items-center justify-between shadow-inner">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-slate-300 font-medium">
              Pi 네트워크 지갑 연동 완료
            </span>
            {isPatron && (
              <span className="ml-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                <span>🌟</span>
                <span>GPNR Patron</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-purple-300 bg-purple-950/50 px-2.5 py-1 rounded border border-purple-800/40">
              {displayId}
            </span>
            <button
              type="button"
              onClick={() => {
                logout();
                checkPatronStatus();
              }}
              className="text-[10px] text-slate-400 hover:text-rose-400 underline ml-1 transition-colors"
            >
              ID 변경
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 transition-opacity duration-300 mt-3">
        <CategoryNews
          selectedCategory={activeCategory}
          username={validUsername}
        />
      </div>

      <style jsx global>{`
        @keyframes gpnrMarquee {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-100%);
          }
        }
        .compliance-marquee {
          animation: gpnrMarquee 35s linear infinite;
        }
        .compliance-marquee:active,
        .compliance-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>
    </main>
  );
}
