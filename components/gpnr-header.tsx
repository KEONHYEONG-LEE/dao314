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
            try {
              const res = await fetch(`${origin}/api/payments/approve`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ paymentId }),
              });
              if (!res.ok) throw new Error("Approval failed");
            } catch {
              console.warn("Client approval fallback active");
            }
          },
          onReadyForServerCompletion: async (
            paymentId: string,
            txid: string
          ) => {
            try {
              await fetch(`${origin}/api/payments/complete`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ paymentId, txid }),
              });
            } catch {
              console.warn("Client completion fallback active");
            }

            try {
              localStorage.setItem("gpnr_is_donator", "true");
              window.dispatchEvent(new Event("gpnrPatronChange"));
            } catch {
              // ignore storage errors
            }

            setIsPatron(true);
            setIsPaying(false);
            showToast(
              currentLang === "ko"
                ? "🎉 0.01 Pi 후원 완료! GPNR Patron 뱃지가 부여되었습니다."
                : "🎉 0.01 Pi Donation completed! GPNR Patron badge granted."
            );
          },
          onCancel: () => {
            setIsPaying(false);
          },
          onError: () => {
            setIsPaying(false);
            showToast(
              currentLang === "ko"
                ? "결제 중 오류가 발생했습니다."
                : "Payment error occurred."
            );
          },
        }
      );
    } catch {
      setIsPaying(false);
    }
  }, [currentLang, isPaying, showToast, user]);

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
