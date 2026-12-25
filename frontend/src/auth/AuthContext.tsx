import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "../services/supabase";
import { api } from "../services/api";
import { track } from "../analytics/analytics";
import { clearGoogleLoginPending, consumeGoogleLoginPending, markGoogleLoginPending } from "../analytics/googleLoginMarker";
import { replaceDraft } from "../store";
import { defaultBioDataState } from "../store/bioDataSlice";
import { draftStorageKey, newDraftSync } from "../store/draftStorage";
import { startDraftSync, stopDraftSync } from "../store/draftSync";

type SendOtpResult = {
  error: Error | null;
  message_id?: number;
  status?: number;
};

type VerifyOtpResult = {
  error: Error | null;
};

type AuthContextValue = {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isConfigured: boolean;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  sendOtp: (phone: string) => Promise<SendOtpResult>;
  verifyOtp: (phone: string, otp: string, messageId: number) => Promise<VerifyOtpResult>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const authUnavailable = () => new Error("Authentication is temporarily unavailable. Please try again later.");

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const otpBindingRef = useRef<{ phone: string; messageId?: number; binding: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    // Google sign-in leaves the site and comes back. The marker is consumed on
    // first use, so repeated SIGNED_IN events (e.g. on tab focus) count once.
    const countGoogleLogin = (nextSession: Session | null) => {
      if (nextSession && consumeGoogleLoginPending()) {
        track("rishte_login_completed", { method: "google" });
      }
    };

    void supabase.auth.getSession().then(({ data }) => {
      countGoogleLogin(data.session);
      setSession(data.session);
      setIsLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      countGoogleLogin(nextSession);
      setSession(nextSession);
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (isLoading) return;
    if (userId) {
      startDraftSync(userId);
    } else {
      stopDraftSync();
    }
  }, [isLoading, userId]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      isLoading,
      isConfigured: isSupabaseConfigured(),
      async signInWithGoogle() {
        if (!supabase) {
          return { error: authUnavailable() };
        }
        markGoogleLoginPending();
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: window.location.origin },
        });
        if (error) {
          clearGoogleLoginPending();
        }
        return { error };
      },
      async sendOtp(phone: string): Promise<SendOtpResult> {
        try {
          const response = await api.post<{ success: boolean; message_id?: number; otp_binding?: string }>(
            "/api/rishte/auth/send-otp",
            { phone },
          );
          // Daanyam's send-otp signs phone + message_id; verify-otp checks it.
          otpBindingRef.current = response.data.otp_binding
            ? { phone, messageId: response.data.message_id, binding: response.data.otp_binding }
            : null;
          return { error: null, message_id: response.data.message_id, status: response.status };
        } catch (err) {
          const status = (err as { response?: { status?: number } }).response?.status;
          const raw =
            (err as { response?: { data?: { error?: string } } }).response?.data?.error
            ?? (err as Error).message
            ?? "Failed to send OTP";
          const message = /timeout/i.test(raw)
            ? "Sending OTP is taking longer than usual. Please wait a moment and try again."
            : raw;
          return { error: new Error(message), status };
        }
      },
      async verifyOtp(phone: string, otp: string, messageId: number): Promise<VerifyOtpResult> {
        if (!supabase) return { error: authUnavailable() };
        try {
          const response = await api.post<{ success: boolean; token_hash: string; email: string }>(
            "/api/rishte/auth/verify-otp",
            {
              phone,
              otp,
              message_id: messageId,
              ...(otpBindingRef.current
                && otpBindingRef.current.phone === phone
                && otpBindingRef.current.messageId === messageId
                ? { otp_binding: otpBindingRef.current.binding }
                : {}),
            },
          );
          const tokenHash = response.data?.token_hash;
          if (!tokenHash) {
            return { error: new Error("Login failed. Please try again.") };
          }
          // An abandoned Google attempt must not also count this phone login.
          clearGoogleLoginPending();
          const { error: verifyError } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: "magiclink",
          });
          if (verifyError) {
            return { error: new Error(verifyError.message || "Failed to establish session") };
          }
          track("rishte_login_completed", { method: "phone_otp" });
          return { error: null };
        } catch (err) {
          const message = (err as { response?: { data?: { error?: string } } }).response?.data?.error
            ?? (err as Error).message
            ?? "OTP verification failed";
          return { error: new Error(message) };
        }
      },
      async signOut() {
        if (!supabase) {
          return;
        }
        // Stopped first, so that the emptied draft is never saved to the account.
        stopDraftSync();
        replaceDraft(defaultBioDataState, newDraftSync);
        window.localStorage.removeItem(draftStorageKey);
        await supabase.auth.signOut();
      },
    }),
    [isLoading, session]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
