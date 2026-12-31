"use client";

import { useState, useEffect, useCallback, useRef } from "react";

declare global {
  interface Window {
    Pi?: any;
    __gpnrPiInitialized?: boolean;
  }
}

export interface PiUser {
  username: string;
  uid?: string;
}

const AUTH_SYNC_EVENT = "gpnrAuthChange";

function isValidId(id: unknown): id is string {
  if (typeof id !== "string" && typeof id !== "number") return false;
  const str = String(id).trim();
  return (
    str !== "" &&
    str !== "undefined" &&
    str !== "null" &&
    str !== "[object Object]"
  );
}

function readStoredId(): string | null {
  try {
    const raw =
      localStorage.getItem("gpnr_kyc_id") ||
      localStorage.getItem("walletAddress");
    if (isValidId(raw)) {
      return raw.trim();
    }
    localStorage.removeItem("gpnr_kyc_id");
    localStorage.removeItem("walletAddress");
    return null;
  } catch {
    return null;
  }
}

function writeStoredId(cleanId: string): void {
  try {
    localStorage.setItem("gpnr_kyc_id", cleanId);
    localStorage.setItem("walletAddress", cleanId);
    window.dispatchEvent(new Event(AUTH_SYNC_EVENT));
  } catch {
    // ignore storage errors
  }
}

function clearStoredId(): void {
  try {
    localStorage.removeItem("gpnr_kyc_id");
    localStorage.removeItem("walletAddress");
    window.dispatchEvent(new Event(AUTH_SYNC_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function usePiNetworkAuthentication() {
  const [user, setUser] = useState<PiUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const authenticatingRef = useRef(false);

  const syncFromStorage = useCallback(() => {
    const saved = readStoredId();
    if (saved) {
      setUser({ username: saved, uid: saved });
      setIsAuthenticated(true);
    } else {
      setUser(null);
      setIsAuthenticated(false);
    }
  }, []);

  const handleIncompletePayment = useCallback(async (payment: any) => {
    const paymentId = payment?.identifier || payment?.paymentId;
    const txid = payment?.transaction?.txid;
    console.warn("미완료 결제 건 발견:", { paymentId, txid, payment });

    if (!paymentId) return;

    try {
      if (txid) {
        await fetch("/api/payments/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paymentId, txid }),
        });
      }
    } catch (err) {
      console.error("미완료 결제 정리 중 오류 발생:", err);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;

    syncFromStorage();
    setIsLoading(false);

    const onStorageSync = () => {
      if (!cancelled) {
        syncFromStorage();
      }
    };

    window.addEventListener("storage", onStorageSync);
    window.addEventListener(AUTH_SYNC_EVENT, onStorageSync);

    const initializePiAuth = async () => {
      if (cancelled || authenticatingRef.current) return;

      if (!window.Pi) {
        if (attempts < 10) {
          attempts += 1;
          retryTimer = setTimeout(initializePiAuth, 500);
        }
        return;
      }

      authenticatingRef.current = true;
      try {
        if (!window.__gpnrPiInitialized) {
          window.Pi.init({ version: "2.0", sandbox: false });
          window.__gpnrPiInitialized = true;
        }

        const scopes = ["username", "payments", "wallet_address"];
        const authResult = await window.Pi.authenticate(
          scopes,
          handleIncompletePayment
        );

        if (cancelled) return;

        const extractedId =
          authResult?.user?.username || authResult?.user?.uid;

        if (isValidId(extractedId)) {
          const cleanId = extractedId.trim();
          const uid = isValidId(authResult?.user?.uid)
            ? authResult.user.uid.trim()
            : cleanId;
          writeStoredId(cleanId);
          setUser({ username: cleanId, uid });
          setIsAuthenticated(true);
        }
      } catch (error) {
        if (!cancelled) {
          console.warn("Pi SDK 자동 인증 스킵/오류:", error);
        }
      } finally {
        authenticatingRef.current = false;
      }
    };

    initializePiAuth();

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      window.removeEventListener("storage", onStorageSync);
      window.removeEventListener(AUTH_SYNC_EVENT, onStorageSync);
    };
  }, [handleIncompletePayment, syncFromStorage]);

  const loginWithKycId = useCallback((kycId: string) => {
    if (!isValidId(kycId)) {
      return false;
    }

    const cleanId = kycId.trim();
    writeStoredId(cleanId);
    setUser({ username: cleanId, uid: cleanId });
    setIsAuthenticated(true);
    return true;
  }, []);

  const logout = useCallback(() => {
    clearStoredId();
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  return {
    user,
    isAuthenticated,
    isLoading,
    loginWithKycId,
    loginWithAddress: loginWithKycId,
    logout,
  };
}
