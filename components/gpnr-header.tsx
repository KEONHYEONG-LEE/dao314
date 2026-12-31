// @ts-nocheck
"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import { usePiNetworkAuthentication } from "../hooks/use-pi-network-authentication";
import PiLogin from "./PiLogin";

interface GpnrHeaderProps {
  currentCategory?: string;
  onCategoryChange?: (categoryId: string) => void;
  currentLanguage?: string;
}

interface LauncherItem {
  id: string;
  icon: string;
  label: string;
  enLabel: string;
}

const FIXED_LAUNCHER_ITEMS: LauncherItem[] = [
  { id: "all", icon: "📱", label: "전체", enLabel: "Top News" },
  { id: "mainnet", icon: "⚡", label: "메인넷", enLabel: "Mainnet" },
  { id: "node", icon: "💻", label: "노드", enLabel: "Node" },
  { id: "mining", icon: "⛏️", label: "마이닝", enLabel: "Mining" },
  { id: "wallet", icon: "👛", label: "지갑", enLabel: "Wallet" },
  { id: "browser", icon: "🌐", label: "브라우저", enLabel: "Browser" },
  { id: "roadmap", icon: "🗺️", label: "로드맵", enLabel: "Roadmap" },
  { id: "whitepaper", icon: "📄", label: "백서", enLabel: "Whitepaper" },
  { id: "community", icon: "👥", label: "커뮤니티", enLabel: "Community" },
  { id: "commerce", icon: "🛒", label: "커머스", enLabel: "Commerce" },
  { id: "kyc", icon: "🆔", label: "KYC", enLabel: "KYC" },
  { id: "developer", icon: "🛠️", label: "개발자", enLabel: "Developers" },
  { id: "ecosystem", icon: "🌱", label: "생태계", enLabel: "Ecosystem" },
  { id: "outlook", icon: "🔮", label: "전망", enLabel: "Price Outlook" },
  { id: "price", icon: "📈", label: "가격", enLabel: "Price" },
  { id: "security", icon: "🛡️", label: "보안", enLabel: "Security" },
  { id: "events", icon: "🎁", label: "이벤트", enLabel: "Events" },
  { id: "legal", icon: "⚖️", label: "법률", enLabel: "Regulations" },
  { id: "calendar", icon: "📅", label: "달력", enLabel: "Calendar" },
];

export function GpnrHeader({
  currentCategory = "all",
  onCategoryChange,
  currentLanguage,
}: GpnrHeaderProps) {
  const [mounted, setMounted] = useState(false);
  const [isLauncherOpen, setIsLauncherOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState("en");
  const [isPaying, setIsPaying] = useState(false);

  const [isPatron, setIsPatron] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const approvingPaymentIdsRef = useRef<Set<string>>(new Set());

  const { user, isAuthenticated, logout } = usePiNetworkAuthentication();

  const localToday = useMemo(() => new Date(), []);
  const [calendarYear, setCalendarYear] = useState(2026);
  const [calendarMonth, setCalendarMonth] = useState(8);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setMounted(true);
    setCalendarYear(localToday.getFullYear());
    setCalendarMonth(localToday.getMonth());

    const syncPatron = () => {
      try {
        setIsPatron(localStorage.getItem("gpnr_is_donator") === "true");
      } catch {
        setIsPatron(false);
      }
    };

    const syncLanguage = () => {
      try {
        const targetLang =
          currentLanguage ||
          localStorage.getItem("language") ||
          localStorage.getItem("gpnr-language") ||
          "en";
        setCurrentLang(targetLang);
      } catch {
        setCurrentLang(currentLanguage || "en");
      }
    };

    syncPatron();
    syncLanguage();

    window.addEventListener("storage", syncPatron);
    window.addEventListener("gpnrPatronChange", syncPatron);
    window.addEventListener("storage", syncLanguage);
    window.addEventListener("languageChange", syncLanguage);

    return () => {
      window.removeEventListener("storage", syncPatron);
      window.removeEventListener("gpnrPatronChange", syncPatron);
      window.removeEventListener("storage", syncLanguage);
      window.removeEventListener("languageChange", syncLanguage);
    };
  }, [localToday, currentLanguage]);

  const { daysArray, startBlankDays } = useMemo(() => {
    const firstDayInstance = new Date(calendarYear, calendarMonth, 1);
    const startDayOfWeek = firstDayInstance.getDay();
    const totalDaysInMonth = new Date(
      calendarYear,
      calendarMonth + 1,
      0
    ).getDate();
    return {
      startBlankDays: Array(startDayOfWeek).fill(null),
      daysArray: Array.from({ length: totalDaysInMonth }, (_, i) => i + 1),
    };
  }, [calendarYear, calendarMonth]);

  const handlePrevMonth = () => {
    setCalendarMonth((prev) => {
      if (prev === 0) {
        setCalendarYear((y) => y - 1);
        return 11;
      }
      return prev - 1;
    });
  };

  const handleNextMonth = () => {
    setCalendarMonth((prev) => {
      if (prev === 11) {
        setCalendarYear((y) => y + 1);
        return 0;
      }
      return prev + 1;
    });
  };

  const postPaymentAction = useCallback(
    async (
      url: string,
      payload: { paymentId: string; txid?: string }
    ) => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        const rawText = await res.text();
        let data: any = null;
        try {
          data = rawText ? JSON.parse(rawText) : null;
        } catch {
          data = rawText;
        }

        if (!res.ok) {
          const message =
            data?.error ||
            data?.message ||
            (typeof data === "string" && data) ||
            `HTTP ${res.status}`;
          throw new Error(message);
        }

        return data;
      } finally {
        clearTimeout(timeoutId);
      }
    },
    []
  );

  const handleDonation = useCallback(async () => {
    if (isPaying) return;

    const piSdk = typeof window !== "undefined" ? window.Pi : undefined;
    if (!piSdk) {
      alert(
        currentLang === "ko"
          ? "Pi Browser에서 접속하거나 SDK 로딩을 확인해 주세요."
          : "Please access through Pi Browser or check SDK loading."
      );
      return;
    }

    try {
      setIsPaying(true);
      const origin = window.location.origin;

      await piSdk.createPayment(
        {
          amount: 0.01,
          memo:
            currentLang === "ko"
              ? "GPNR 서비스 후원 (0.01 Pi)"
              : "GPNR Service Support (0.01 Pi)",
          metadata: {
            type: "one-time-donation",
            app: "GPNR",
            username: user?.username || "anonymous",
          },
        },
        {
          onReadyForServerApproval: async (paymentId: string) => {
            if (!paymentId || approvingPaymentIdsRef.current.has(paymentId)) {
              return;
            }
            approvingPaymentIdsRef.current.add(paymentId);
            try {
              await postPaymentAction(`${origin}/api/payments/approve`, {
                paymentId,
              });
            } catch (error: any) {
              console.error("Approval failed:", error);
              setIsPaying(false);
              showToast(
                currentLang === "ko"
                  ? `결제 승인 실패: ${error?.message || "서버 응답 오류"}`
                  : `Approval failed: ${error?.message || "Server error"}`
              );
            } finally {
              approvingPaymentIdsRef.current.delete(paymentId);
            }
          },
          onReadyForServerCompletion: async (
            paymentId: string,
            txid: string
          ) => {
            try {
              await postPaymentAction(`${origin}/api/payments/complete`, {
                paymentId,
                txid,
              });

              try {
                localStorage.setItem("gpnr_is_donator", "true");
                window.dispatchEvent(new Event("gpnrPatronChange"));
              } catch {
                // ignore storage errors
              }

              setIsPatron(true);
              showToast(
                currentLang === "ko"
                  ? "🎉 0.01 Pi 후원 완료! GPNR Patron 뱃지가 부여되었습니다."
                  : "🎉 0.01 Pi Donation completed! GPNR Patron badge granted."
              );
            } catch (error: any) {
              console.error("Completion failed:", error);
              showToast(
                currentLang === "ko"
                  ? `완료 처리 실패: ${error?.message || "서버 응답 오류"}`
                  : `Completion failed: ${error?.message || "Server error"}`
              );
            } finally {
              setIsPaying(false);
            }
          },
          onCancel: () => {
            setIsPaying(false);
          },
          onError: (error: any) => {
            setIsPaying(false);
            showToast(
              currentLang === "ko"
                ? `결제 중 오류가 발생했습니다: ${error?.message || ""}`
                : `Payment error occurred: ${error?.message || ""}`
            );
          },
        }
      );
    } catch (error: any) {
      setIsPaying(false);
      showToast(
        currentLang === "ko"
          ? `결제창 오류: ${error?.message || "다시 시도해 주세요."}`
          : `Payment modal error: ${error?.message || "Please try again."}`
      );
    }
  }, [currentLang, isPaying, postPaymentAction, showToast, user]);

  if (!mounted) return null;

  const displayId = user?.username
    ? user.username.length > 12
      ? `${user.username.slice(0, 6)}...${user.username.slice(-6)}`
      : user.username
    : "";

  return (
    <>
      <header className="sticky top-0 z-[60] w-full bg-[#0f172a]/80 border-b border-slate-800 backdrop-blur-xl transition-colors notranslate">
        <div className="mx-auto max-w-7xl px-3">
          <div className="flex h-[44px] items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="font-black text-lg tracking-tighter cursor-pointer bg-transparent"
                style={{ animation: "gpnr-lighting 14s steps(1) infinite" }}
                onClick={() => onCategoryChange && onCategoryChange("all")}
              >
                GPNR
                <style>{`
                  @keyframes gpnr-lighting {
                    0%, 100% { color: #6b0b8c; text-shadow: 0 0 12px rgba(107, 11, 140, 0.5); }
                    14.2% { color: #ef4444; text-shadow: none; }
                    28.4% { color: #f59e0b; text-shadow: none; }
                    42.6% { color: #eab308; text-shadow: none; }
                    56.8% { color: #22c55e; text-shadow: none; }
                    71.0% { color: #3b82f6; text-shadow: none; }
                    85.2% { color: #a855f7; text-shadow: none; }
                  }
                `}</style>
              </button>

              {isPatron && (
                <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] px-1.5 py-0.5 rounded-full font-bold flex items-center gap-1">
                  <span>🌟</span>
                  <span>Patron</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDonation}
                disabled={isPaying}
                className="flex items-center gap-1 bg-[#f7a145]/20 text-[#f7a145] px-2.5 py-1 rounded-full border border-[#f7a145]/40 hover:bg-[#f7a145]/30 active:scale-95 transition-all text-[10px] font-bold disabled:opacity-50"
              >
                <span>π</span>
                <span>{isPaying ? "..." : "0.01 후원"}</span>
              </button>

              <button
                type="button"
                aria-label="메뉴 열기"
                onClick={() => setIsLauncherOpen((prev) => !prev)}
                className={`px-2 py-1 rounded-lg text-lg font-bold transition-all ${
                  isLauncherOpen
                    ? "bg-slate-800 text-[#deff9a]"
                    : "text-slate-300 hover:bg-slate-800/60"
                }`}
              >
                ☰
              </button>

              {isAuthenticated && user ? (
                <div className="flex items-center gap-1.5 bg-purple-950/40 border border-purple-800/40 px-2 py-0.5 rounded-lg text-[10px] font-mono text-purple-300 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{displayId}</span>
                  <button
                    type="button"
                    onClick={logout}
                    className="ml-1 text-[9px] text-slate-400 hover:text-white underline"
                  >
                    ID 변경
                  </button>
                </div>
              ) : (
                <div className="text-[10px] text-amber-400 bg-amber-950/30 border border-amber-800/40 px-2 py-0.5 rounded-lg font-medium">
                  🔑 ID 미인증
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {toastMessage && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[100] bg-slate-900/95 border border-amber-500/50 text-amber-300 px-4 py-2 rounded-full text-xs font-semibold shadow-2xl backdrop-blur-md">
          {toastMessage}
        </div>
      )}

      <PiLogin />

      {isLauncherOpen && (
        <div className="fixed top-[49px] right-4 z-[70] w-[320px] max-h-[80vh] overflow-y-auto bg-slate-900/95 border border-slate-800 rounded-2xl p-4 shadow-2xl backdrop-blur-xl">
          <div className="grid grid-cols-3 gap-3">
            {FIXED_LAUNCHER_ITEMS.map((item) => {
              const isSelected = currentCategory === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    if (item.id === "calendar") {
                      setIsCalendarOpen(true);
                    } else if (onCategoryChange) {
                      onCategoryChange(item.id);
                    }
                    setIsLauncherOpen(false);
                  }}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all group ${
                    isSelected
                      ? "bg-slate-800 border-slate-600 font-bold"
                      : "bg-slate-800/40 border-transparent hover:bg-slate-800 hover:border-slate-700"
                  }`}
                >
                  <span className="text-2xl mb-1 group-hover:scale-110 transition-transform">
                    {item.icon}
                  </span>
                  <span className="text-[11px] text-slate-300 text-center font-medium truncate w-full whitespace-nowrap">
                    {currentLang === "ko" ? item.label : item.enLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {isAuthenticated && (
            <div className="mt-4 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  logout();
                  setIsLauncherOpen(false);
                }}
                className="w-full py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-semibold text-xs rounded-xl transition-colors"
              >
                {currentLang === "ko"
                  ? "KYC ID 해제 및 다시 입력"
                  : "Reset KYC ID"}
              </button>
            </div>
          )}
        </div>
      )}

      {isCalendarOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>📅</span>
                <span>
                  {currentLang === "ko" ? "달력 (Calendar)" : "Calendar"}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCalendarOpen(false)}
                className="text-slate-400 hover:text-white font-bold text-sm px-2 py-1 rounded hover:bg-slate-800"
              >
                ✕
              </button>
            </div>
            <div className="p-4">
              <div className="flex justify-between items-center mb-3">
                <div className="text-sm font-black text-[#deff9a] flex items-center gap-1">
                  {currentLang === "ko" ? (
                    <>
                      <span>{calendarYear}</span>년 <span>{calendarMonth + 1}</span>월
                    </>
                  ) : (
                    <>
                      <span>
                        {new Date(calendarYear, calendarMonth).toLocaleString(
                          "en-US",
                          { month: "long" }
                        )}
                      </span>{" "}
                      <span>{calendarYear}</span>
                    </>
                  )}
                </div>
                <div className="flex gap-3 text-sm text-slate-400">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    className="hover:text-white px-2 py-0.5 bg-slate-800 rounded transition-colors"
                  >
                    ◀
                  </button>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    className="hover:text-white px-2 py-0.5 bg-slate-800 rounded transition-colors"
                  >
                    ▶
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-7 text-center text-[11px] font-bold text-slate-500 mb-2">
                {currentLang === "ko" ? (
                  <>
                    <div className="text-red-400">일</div>
                    <div>월</div>
                    <div>화</div>
                    <div>수</div>
                    <div>목</div>
                    <div>금</div>
                    <div className="text-blue-400">토</div>
                  </>
                ) : (
                  <>
                    <div className="text-red-400">SUN</div>
                    <div>MON</div>
                    <div>TUE</div>
                    <div>WED</div>
                    <div>THU</div>
                    <div>FRI</div>
                    <div className="text-blue-400">SAT</div>
                  </>
                )}
              </div>
              <div className="grid grid-cols-7 text-center gap-y-2 text-xs text-slate-300">
                {startBlankDays.map((_, index) => (
                  <div key={`blank-${index}`} className="text-slate-700" />
                ))}
                {daysArray.map((day) => {
                  const isToday =
                    localToday.getDate() === day &&
                    localToday.getMonth() === calendarMonth &&
                    localToday.getFullYear() === calendarYear;
                  return (
                    <div
                      key={`day-${day}`}
                      className="flex items-center justify-center"
                    >
                      {isToday ? (
                        <div className="bg-[#f7a145] text-slate-950 font-black rounded-full w-6 h-6 flex items-center justify-center shadow-md">
                          {day}
                        </div>
                      ) : (
                        <span className="w-6 h-6 flex items-center justify-center">
                          {day}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800/60 text-[11px] text-slate-400">
                <div className="flex items-center gap-2 text-[#f7a145] font-semibold mb-1">
                  <span className="w-1.5 h-1.5 bg-[#f7a145] rounded-full" />
                  <span>{currentLang === "ko" ? "[안내]" : "[Notice]"}</span>
                </div>
                <p className="pl-3.5">
                  {currentLang === "ko"
                    ? "· 파이 네트워크 글로벌 에코시스템 뉴스 카운트다운 연동 중"
                    : "· Pi Network Global Ecosystem News countdown is in sync"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
