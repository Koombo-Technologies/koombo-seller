"use client";

import { useEffect, useMemo, useRef, useState, ReactNode, KeyboardEvent } from "react";
import GoogleButton, { decodeGoogleCredential } from "../GoogleButton";
import { getSellerAppUrl } from "../../../lib/seller-app-url";
import { GOOGLE_CLIENT_ID } from "../../../lib/auth-config";
import { connectSellerTelegram, createConnectNonce, fetchTelegramConfig, openTelegramDeepLink, pollTelegramConnect } from "../../../lib/telegram-connect";

/* ============ CONFIG (royal purple: #5B21B6 / hover #4C1D95 / dark #24133F) ============ */
const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE ||
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  (process.env.NODE_ENV === "development" ? "http://localhost:5000" : "https://koombo-back.onrender.com")
).replace(/\/+$/, "").replace(/\/api$/i, "");

/* The wizard is 7 steps; Telegram is linked only after the seller account exists. */
const TOTAL_STEPS = 7;
const SELLER_SIGNUP_DRAFT_KEY = "koombo_seller_signup_draft_v2";

interface SellerFormData { fullName: string; businessName: string; phone: string; email: string; password: string; location: string; categories: string[]; sellerType: string }
type CredentialMethod = "email" | "google";

const CATEGORIES = ["Fashion", "Electronics", "Phones & Accessories", "Food", "Books", "Beauty", "Home & Furniture", "Services", "Sports", "Other"];
const CATEGORY_EMOJI: Record<string, string> = {
  Fashion: "👗",
  Electronics: "🔌",
  "Phones & Accessories": "📱",
  Food: "🍲",
  Books: "📚",
  Beauty: "💄",
  "Home & Furniture": "🛋️",
  Services: "🛠️",
  Sports: "⚽",
  Other: "✨",
};
const LOCATIONS = ["Sunyani", "Kumasi", "Accra", "Takoradi", "Cape Coast", "Tamale", "Other"];

const STEP_META = [
  { title: "Let's name your shop", sub: "Buyers will see this on your storefront." },
  { title: "How can we reach you?", sub: "Used for account security and seller updates only." },
  { title: "Where is your shop?", sub: "Pick the town or city where you sell." },
  { title: "What do you sell?", sub: "Choose every category that fits your shop." },
  { title: "Create your account", sub: "Sign up with Google, or use your email and a password." },
  { title: "Get buyer messages on Telegram", sub: "Link Telegram now, or do it later from your seller dashboard." },
];

/* One native-feeling font everywhere: SF Pro on iPhone, Roboto on Android, Segoe UI on Windows. No download needed. */
const FONT_STACK = "var(--font-jakarta), sans-serif";

/* ============ ICONS ============ */
function Svg({ children, size = 20, fill = false, sw = 2 }: { children: ReactNode; size?: number; fill?: boolean; sw?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke={fill ? "none" : "currentColor"} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}
const ChevronLeftIcon = ({ size = 22 }: { size?: number }) => <Svg size={size} sw={2.6}><path d="m15 18-6-6 6-6" /></Svg>;
const CheckIcon = ({ size = 14 }: { size?: number }) => <Svg size={size} sw={3}><path d="M20 6 9 17l-5-5" /></Svg>;
const UserIcon = ({ size = 20 }: { size?: number }) => <Svg size={size}><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8" /></Svg>;
const StoreIcon = ({ size = 20 }: { size?: number }) => <Svg size={size}><path d="M3 9l1-5h16l1 5M5 9v11h14V9M9 20v-5h6v5" /></Svg>;
const TelegramIcon = ({ size = 18 }: { size?: number }) => <Svg size={size} fill><path d="M21.7 3.2 18.4 20c-.2 1.2-.9 1.5-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.8 13.6.9 12c-1.1-.3-1.1-1.1.2-1.6L20.3 3c.9-.3 1.7.2 1.4.2Z" /></Svg>;
const BellIcon = ({ size = 18 }: { size?: number }) => <Svg size={size}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" /></Svg>;
const ChatIcon = ({ size = 18 }: { size?: number }) => <Svg size={size}><path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 9.5 9.5 0 0 1-4-.9L3 21l1.9-4.7A8.2 8.2 0 0 1 3 11.5 8.5 8.5 0 1 1 21 11.5Z" /></Svg>;
const PhoneIcon = ({ size = 20 }: { size?: number }) => <Svg size={size}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" /></Svg>;
const MailIcon = ({ size = 20 }: { size?: number }) => <Svg size={size}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></Svg>;
const PinIcon = ({ size = 14 }: { size?: number }) => <Svg size={size}><path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></Svg>;
const LockIcon = ({ size = 20 }: { size?: number }) => <Svg size={size}><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></Svg>;
const EyeIcon = ({ size = 20 }: { size?: number }) => <Svg size={size}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></Svg>;
const EyeOffIcon = ({ size = 20 }: { size?: number }) => <Svg size={size}><path d="M3 3l18 18M10.6 5.1A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.2-1M9.9 9.9a3 3 0 0 0 4.2 4.2" /></Svg>;
const Spinner = () => (
  <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".3" strokeWidth="3" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

/* ============ SMALL UI PIECES ============ */

/* Live shop card at the top of every step so the seller sees their shop take shape. */
function MiniPreview({ data }: { data: SellerFormData }) {
  const shop = data.businessName.trim();
  const user = data.fullName.trim().replace(/^@/, "");
  const initial = (shop || user || "K").charAt(0).toUpperCase();
  return (
    <div className="flex items-center gap-3 rounded-3xl bg-[#4C1D95] p-3.5 text-white">
      <span key={initial} className="animate-fade-in-up grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-lg font-bold text-[#4C1D95]">{initial}</span>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-semibold leading-tight ${shop ? "text-white" : "text-white/45"}`}>{shop || "Your shop name"}</p>
        <p className="mt-0.5 flex items-center gap-1 truncate text-xs font-normal text-white/70">
          {data.location ? (<><PinIcon size={12} />{data.location}</>) : <span className="text-white/40">Location not set</span>}
        </p>
      </div>
      {data.categories.length > 0 && (
        <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium">{data.categories.length} {data.categories.length === 1 ? "category" : "categories"}</span>
      )}
    </div>
  );
}

/* Labelled input with a leading icon and a green tick once the value is valid. */
function Field({ id, label, icon, valid = false, children }: { id: string; label: string; icon: ReactNode; valid?: boolean; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-[#24133F]">{label}</label>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 grid -translate-y-1/2 place-items-center text-[#8B5CF6]">{icon}</span>
        {children}
        {valid && (
          <span className="animate-fade-in-up pointer-events-none absolute right-4 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full bg-emerald-500 text-white">
            <CheckIcon size={12} />
          </span>
        )}
      </div>
    </div>
  );
}

/* ============ MAIN ============ */
export default function TelegramListPage() {
  const [subStep, setSubStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [credentialMethod, setCredentialMethod] = useState<CredentialMethod>(GOOGLE_CLIENT_ID ? "google" : "email");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [googleCredential, setGoogleCredential] = useState("");
  const [telegramConnectionToken, setTelegramConnectionToken] = useState<string | null>(null);
  const [telegramConnected, setTelegramConnected] = useState(false);
  const [telegramNotice, setTelegramNotice] = useState("");
  // sellerType is no longer asked in the wizard; keep a default so the backend payload stays valid.
  const [formData, setFormData] = useState<SellerFormData>({ fullName: "", businessName: "", phone: "", email: "", password: "", location: "", categories: [], sellerType: "individual" });
  const [telegramBotUsername, setTelegramBotUsername] = useState(() => (process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "").replace(/^@/, "").trim());
  const [draftRestored, setDraftRestored] = useState(false);
  const firstRender = useRef(true);

  // Prevent already signed-in sellers from seeing the setup wizard and send them directly to their dashboard.
  useEffect(() => {
    const sellerId = window.localStorage.getItem("seller_id") || window.localStorage.getItem("sellerId");
    const sellerToken = window.localStorage.getItem("seller_token") || window.localStorage.getItem("token");
    if (sellerId && sellerToken) {
      const path = `/seller/dashboard/${encodeURIComponent(sellerId)}#seller_token=${encodeURIComponent(sellerToken)}`;
      window.location.replace(getSellerAppUrl(path));
    }
  }, []);

  // Keep non-secret signup details when the user refreshes or returns to this
  // tab. Passwords and Google credentials are deliberately never persisted.
  useEffect(() => {
    try {
      const rawDraft = window.localStorage.getItem(SELLER_SIGNUP_DRAFT_KEY);
      if (rawDraft) {
        const draft = JSON.parse(rawDraft);
        if (draft?.formData && typeof draft.formData === "object") {
          setFormData((current) => ({ ...current, ...draft.formData, password: "" }));
        }
        if (Number.isInteger(draft?.subStep) && draft.subStep >= 1 && draft.subStep <= TOTAL_STEPS) {
          setSubStep(draft.subStep);
        }
      }
    } catch {
      try { window.localStorage.removeItem(SELLER_SIGNUP_DRAFT_KEY); } catch {}
    } finally {
      setDraftRestored(true);
    }
  }, []);

  useEffect(() => {
    if (!draftRestored) return;
    try {
      const { password: _password, ...safeFormData } = formData;
      window.localStorage.setItem(SELLER_SIGNUP_DRAFT_KEY, JSON.stringify({ formData: safeFormData, subStep }));
    } catch {
      // Signup remains usable when browser storage is unavailable.
    }
  }, [draftRestored, formData, subStep]);

  // The bot handle comes from the backend so the deep link always targets the
  // bot that owns the webhook/poller.
  useEffect(() => {
    let cancelled = false;
    void fetchTelegramConfig().then((config) => {
      if (!cancelled && config.botUsername) setTelegramBotUsername(config.botUsername);
    });
    return () => { cancelled = true; };
  }, []);

  // Bring the next step into view on phones, where steps can be taller than the screen.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [subStep]);

  const isValidEmail = (value: string) => /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/.test(value.trim());

  const sellerDetailsValid = useMemo(
    () => formData.fullName.trim().length >= 2 && formData.businessName.trim().length >= 2 && formData.phone.trim().length >= 7 && isValidEmail(formData.email) && formData.location.trim().length > 0 && formData.categories.length > 0,
    [formData]
  );

  const updateField = (field: keyof SellerFormData, value: string) => { setFormData((p) => ({ ...p, [field]: value })); setError(""); };
  const toggleCategory = (c: string) => {
    setFormData((p) => ({ ...p, categories: p.categories.includes(c) ? p.categories.filter((i) => i !== c) : [...p.categories, c] }));
    setError("");
  };

  const createSellerAccount = async (forcedMethod?: CredentialMethod): Promise<{ id: string; token: string } | null> => {
    const activeMethod = forcedMethod ?? (credentialMethod === "google" && !GOOGLE_CLIENT_ID ? "email" : credentialMethod);
    let email = formData.email.trim().toLowerCase();
    if (activeMethod === "google") {
      const googleProfile = decodeGoogleCredential(googleCredential);
      if (!googleProfile?.emailVerified || !googleProfile.email) {
        setError("Select a Google account with a verified email before continuing.");
        return null;
      }
      email = googleProfile.email.trim().toLowerCase();
      setFormData((previous) => ({ ...previous, email }));
    }
    if (!sellerDetailsValid) { setError("Please complete all required seller details."); return null; }
    if (activeMethod === "email" && formData.password.length < 8) {
      setError("Your password must be at least 8 characters.");
      return null;
    }
    if (activeMethod === "email" && formData.password !== confirmPassword) {
      setError("Your passwords do not match. Please re-enter them.");
      return null;
    }
    if (activeMethod === "google" && !GOOGLE_CLIENT_ID) {
      setCredentialMethod("email");
      setGoogleCredential("");
      return createSellerAccount("email");
    }
    if (activeMethod === "google" && !googleCredential) { setError("Connect your Google account to continue."); return null; }
    setIsSubmitting(true); setError("");
    try {
      const registrationDetails = { fullName: formData.fullName.trim(), businessName: formData.businessName.trim(), phone: formData.phone.trim(), email, password: activeMethod === "email" ? formData.password : undefined, location: formData.location.trim(), categories: formData.categories, sellerType: formData.sellerType, status: "pending", telegramConnected: false, sendWelcomeEmail: true, referredByCode: typeof window !== 'undefined' ? (new URLSearchParams(window.location.search).get('ref') || new URLSearchParams(window.location.search).get('referredByCode') || window.localStorage.getItem('koombo_referral_code') || undefined) : undefined, referralVisitorId: typeof window !== 'undefined' ? window.localStorage.getItem('koombo_referral_visitor') || undefined : undefined };
      const registrationUrl = activeMethod === "google"
        ? `${API_BASE_URL}/api/sellers/auth/google`
        : `${API_BASE_URL}/api/sellers/register`;
      const response = activeMethod === "google"
        ? await fetch(registrationUrl, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ credential: googleCredential, ...registrationDetails }),
          })
        : await fetch(registrationUrl, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(registrationDetails),
      });
      let data: any = null;
      try { data = await response.json(); } catch { data = null; }

      const id = data?.sellerId || data?.seller?.id || data?.seller?._id || data?._id || data?.id || null;
      if (response.status === 409) throw new Error("A seller account already exists for this email. Use the seller dashboard address saved when the account was created.");

      if (!response.ok) {
        if (response.status === 404 && activeMethod === "google") {
          throw new Error(`Google seller authentication endpoint was not found at ${registrationUrl}. Deploy the latest backend and confirm GOOGLE_CLIENT_ID is configured.`);
        }
        if (response.status === 404) {
          throw new Error(`Seller ${"registration"} endpoint was not found (${registrationUrl}). Check that NEXT_PUBLIC_API_BASE points to the seller backend and that this endpoint is deployed.`);
        }
        throw new Error(data?.message || data?.error || `Could not create seller account (HTTP ${response.status}).`);
      }
      if (!id) throw new Error("Seller account was created but no seller ID was returned.");
      const sellerAccountId = String(id);
      if (!data?.token) throw new Error("Seller account was created, but its dashboard session could not be started. Seller ID: " + sellerAccountId);
      const sessionToken = String(data.token);
      window.localStorage.setItem("seller_id", sellerAccountId);
      window.localStorage.setItem("sellerId", sellerAccountId);
      window.localStorage.setItem("seller_token", sessionToken);
      window.localStorage.setItem("token", sessionToken);
      window.localStorage.removeItem("connectorId");
      window.localStorage.removeItem("connector_id");
      window.localStorage.removeItem(SELLER_SIGNUP_DRAFT_KEY);
      setTelegramConnectionToken(data?.telegramConnectionToken || null);
      return { id: sellerAccountId, token: sessionToken };
    } catch (err) {
      console.error("Seller registration error:", err);
      setError(err instanceof Error ? err.message : "Unable to create seller account.");
      return null;
    } finally { setIsSubmitting(false); }
  };

  const connectTelegramForSeller = async () => {
    const sellerId = typeof window !== "undefined" ? window.localStorage.getItem("seller_id") : null;
    const sellerToken = typeof window !== "undefined" ? window.localStorage.getItem("seller_token") : null;

    if (!sellerId || !sellerToken) {
      setTelegramNotice("Finish creating your seller account, then connect Telegram from the dashboard so buyer messages can be linked to the right store.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    setTelegramNotice("Connecting Telegram…");

    try {
      const nonce = createConnectNonce();
      const link = await connectSellerTelegram({
        sellerId,
        email: formData.email.trim().toLowerCase() || undefined,
        token: sellerToken || undefined,
        nonce,
      });

      setTelegramConnectionToken(link.telegramLink || null);
      setTelegramConnected(Boolean(link.alreadyConnected));
      setTelegramNotice(link.alreadyConnected
        ? "Telegram is already connected to this seller."
        : "Telegram opened. Press Start in the bot to finish connecting your seller account.");
      if (!link.alreadyConnected) openTelegramDeepLink(link.telegramLink);

      const initialStatus = await pollTelegramConnect({ nonce });
      if (initialStatus?.connected || initialStatus?.status === "connected") {
        setTelegramConnected(true);
        setTelegramNotice("✅ Telegram connected. You can now receive buyer notifications and replies in this chat.");
        return;
      }

      if (initialStatus?.status === "conflict") {
        setError("That Telegram account is already connected to another seller. Sign in to that seller first if you need to switch it.");
        return;
      }
      if (initialStatus?.status === "expired") {
        setError("That Telegram link expired. Please try the Connect Telegram button again.");
        return;
      }

      setTelegramNotice("Telegram opened. Press Start in the bot to finish connecting your seller account.");
      let attempts = 0;
      const statusTimer = window.setInterval(async () => {
        attempts += 1;
        const status = await pollTelegramConnect({ nonce });
        if (status?.connected || status?.status === "connected") {
          window.clearInterval(statusTimer);
          setTelegramConnected(true);
          setTelegramNotice("Telegram connected. Buyer messages can now reach your chat.");
        } else if (status?.status === "conflict" || status?.status === "expired" || attempts >= 40) {
          window.clearInterval(statusTimer);
          if (status?.status === "conflict") {
            setError("That Telegram account is already connected to another seller. Sign in to that seller first if you need to switch it.");
          } else if (status?.status === "expired") {
            setError("That Telegram link expired. Please try the Connect Telegram button again.");
          }
        }
      }, 3000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to connect Telegram. Please try again.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openTelegramBot = () => {
    if (telegramConnectionToken) {
      openTelegramDeepLink(telegramConnectionToken);
      return;
    }
    void connectTelegramForSeller();
  };

  const goBack = () => {
    setError("");
    if (subStep > 1) setSubStep((p) => p - 1);
    else if (typeof window !== "undefined" && window.history.length > 1) window.history.back();
  };

  const canProceedSubStep = () => {
    switch (subStep) {
      case 1: return formData.fullName.trim().length >= 2 && formData.businessName.trim().length >= 2;
      case 2: return formData.phone.trim().length >= 7 && isValidEmail(formData.email);
      case 3: return formData.location.trim().length > 0;
      case 4: return formData.categories.length > 0;
      case 6:
        return credentialMethod === "google"
          ? googleCredential.length > 0
          : formData.fullName.trim().length >= 2 && isValidEmail(formData.email) && formData.password.length >= 8 && formData.password === confirmPassword;
      case 7: return true;
      default: return false;
    }
  };

  // The dashboard reads the seller session from localStorage, but a fresh tab
  // (or a different subdomain) may not share it, so the token travels in the
  // URL fragment where it never reaches server logs.
  const dashboardHref = (id: string) => {
    const token = typeof window !== "undefined" ? window.localStorage.getItem("seller_token") : null;
    const path = `/seller/dashboard/${encodeURIComponent(id)}${token ? `#seller_token=${encodeURIComponent(token)}` : ""}`;
    return getSellerAppUrl(path);
  };

  const handleSubStepNext = async () => {
    if (isSubmitting) return;
    if (!canProceedSubStep()) {
      setError(subStep === 4 ? "Pick at least one category." : subStep === 3 ? "Choose where your shop is." : "Please fill in the required fields.");
      return;
    }
    if (subStep === 6) {
      const existingSellerId = window.localStorage.getItem("seller_id") || window.localStorage.getItem("sellerId");
      const existingSellerToken = window.localStorage.getItem("seller_token") || window.localStorage.getItem("token");
      if (existingSellerId && existingSellerToken) {
        setSubStep(7);
        setError("");
        return;
      }
      const createdSeller = await createSellerAccount();
      if (createdSeller) {
        setSubStep(7);
        setError("");
      }
      return;
    }
    if (subStep === 7) {
      const sellerId = window.localStorage.getItem("seller_id") || window.localStorage.getItem("sellerId");
      if (!sellerId) {
        setError("Your account session is missing. Please sign in to continue.");
        return;
      }
      // Replace the setup route in browser history so the seller lands on the
      // dashboard immediately and cannot bounce back into the onboarding wizard.
      window.location.replace(dashboardHref(sellerId));
      return;
    }
    setSubStep((p) => p + 1);
    setError("");
  };

  // Enter on the phone keyboard moves to the next step.
  const onEnter = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" && (event.target as HTMLElement).tagName === "INPUT") {
      event.preventDefault();
      void handleSubStepNext();
    }
  };

  // 16px font on inputs so iOS Safari does not zoom in on focus. 56px tall = comfortable thumb target.
  const inputClass = "h-14 w-full [@media(max-height:700px)]:h-12 rounded-2xl border-2 border-transparent bg-[#F5F2FA] pl-12 pr-12 text-base font-medium text-[#24133F] outline-none transition placeholder:font-medium placeholder:text-slate-400 focus:border-[#5B21B6] focus:bg-white focus:ring-4 focus:ring-[#5B21B6]/10";

  const passwordScore = (() => {
    const p = formData.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8) s += 1;
    if (p.length >= 12) s += 1;
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s += 1;
    if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s += 1;
    return s;
  })();
  const passwordLabel = ["", "Weak", "Okay", "Good", "Strong"][passwordScore];
  const passwordColor = ["bg-slate-200", "bg-red-400", "bg-amber-400", "bg-emerald-400", "bg-emerald-500"][passwordScore];

  const meta = STEP_META[subStep - 1] ?? STEP_META[0];
  // One size scale for every tappable control: 56px normally, 48px on short screens (height under 700px).
  const rowH = "min-h-14 [@media(max-height:700px)]:min-h-12";
  const ready = canProceedSubStep();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('ref') || params.get('referredByCode') || '';
    if (!code) return;

    window.localStorage.setItem('koombo_referral_code', code);
    let visitorId = window.localStorage.getItem('koombo_referral_visitor');
    if (!visitorId) {
      visitorId = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
      visitorId = visitorId.slice(0, 80).replace(/[^a-zA-Z0-9_-]/g, '');
      window.localStorage.setItem('koombo_referral_visitor', visitorId);
    }

    const apiBase = (process.env.NEXT_PUBLIC_API_BASE || process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : '')).replace(/\/+$/, '').replace(/\/api$/i, '');
    if (apiBase && visitorId) {
      fetch(`${apiBase}/api/connectors/referral/${encodeURIComponent(code)}/click`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitorId }),
        keepalive: true,
      }).catch(() => undefined);
    }
  }, []);

  return (
    <div className="min-h-dvh bg-[#ECE7F6] text-[#24133F] antialiased" style={{ fontFamily: FONT_STACK }}>
      <style jsx global>{`
        button, input, select, textarea { font-family: inherit; }
        html { scroll-behavior: smooth; -webkit-text-size-adjust: 100%; -webkit-tap-highlight-color: transparent; }
        body { overscroll-behavior-y: none; }
        @keyframes fade-in-up { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:none} }
        .animate-fade-in-up { animation: fade-in-up .4s cubic-bezier(.16,1,.3,1) both; }
        @media (prefers-reduced-motion: reduce) { *,*::before,*::after { animation-duration:.01ms !important; animation-iteration-count:1 !important; scroll-behavior:auto !important; transition-duration:.01ms !important; } }
      `}</style>

      {/* App shell: full-width on phones, a phone-sized column on bigger screens */}
      <div className="mx-auto flex min-h-dvh w-full max-w-120 flex-col bg-white sm:shadow-[0_0_60px_rgba(36,19,63,.12)]">

        {/* ===== TOP BAR: back + segmented progress ===== */}
        <header className="sticky top-0 z-20 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur">
          <div className="flex h-14 items-center gap-3 px-3 min-[380px]:px-4">
            <button
              type="button"
              onClick={goBack}
              aria-label="Go back"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#F5F2FA] text-[#24133F] transition active:scale-95"
            >
              <ChevronLeftIcon />
            </button>
            <div
              className="grid flex-1 gap-1.5"
              style={{ gridTemplateColumns: `repeat(${TOTAL_STEPS}, minmax(0, 1fr))` }}
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={TOTAL_STEPS}
              aria-valuenow={subStep}
              aria-label="Setup progress"
            >
              {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
                <span key={i} className={`h-1.5 rounded-full transition-colors duration-500 ${i < subStep ? "bg-[#5B21B6]" : "bg-[#E4DFF0]"}`} />
              ))}
            </div>
            <span className="w-9 shrink-0 text-right text-[13px] font-semibold tabular-nums text-[#5B21B6]">{subStep}/{TOTAL_STEPS}</span>
          </div>
        </header>

        {/* ===== CONTENT ===== */}
        <main className="flex-1 px-5 pb-6 pt-3 min-[380px]:px-6" onKeyDown={onEnter}>
          <MiniPreview data={formData} />

          <div key={subStep} className="animate-fade-in-up">
            <h1 className="mt-6 text-[22px] font-bold leading-tight tracking-tight min-[380px]:text-2xl">{meta.title}</h1>
            <p className="mt-1.5 text-sm leading-5 text-slate-500">{meta.sub}</p>

            <div className="mt-6 space-y-5">
              {subStep === 1 && (
                <>
                  <Field id="seller-shop" label="Shop name" icon={<StoreIcon />} valid={formData.businessName.trim().length >= 2}>
                    <input id="seller-shop" autoComplete="organization" enterKeyHint="next" value={formData.businessName} onChange={(e) => updateField("businessName", e.target.value)} className={inputClass} placeholder="e.g. Richy's Fashion" />
                  </Field>
                  <Field id="seller-name" label="Your name" icon={<UserIcon />} valid={formData.fullName.trim().length >= 2}>
                    <input id="seller-name" autoComplete="name" enterKeyHint="next" value={formData.fullName} onChange={(e) => updateField("fullName", e.target.value)} className={inputClass} placeholder="Your full name" />
                  </Field>
                </>
              )}

              {subStep === 2 && (
                <>
                  <Field id="seller-phone" label="Phone number" icon={<PhoneIcon />} valid={formData.phone.trim().length >= 7}>
                    <input id="seller-phone" type="tel" inputMode="tel" autoComplete="tel" enterKeyHint="next" value={formData.phone} onChange={(e) => updateField("phone", e.target.value)} className={inputClass} placeholder="024 000 0000" />
                  </Field>
                  <Field id="seller-email" label="Email address" icon={<MailIcon />} valid={isValidEmail(formData.email)}>
                    <input id="seller-email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" enterKeyHint="next" value={formData.email} onChange={(e) => updateField("email", e.target.value)} className={inputClass} placeholder="you@example.com" />
                  </Field>
                </>
              )}

              {subStep === 3 && (
                <div role="radiogroup" aria-label="Town or city" className="space-y-2.5">
                  {LOCATIONS.map((location) => {
                    const on = formData.location === location;
                    return (
                      <button
                        key={location}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => updateField("location", location)}
                        className={`flex ${rowH} w-full items-center gap-3 rounded-2xl border-2 px-4 text-left text-[15px] font-medium transition active:scale-[.99] ${
                          on ? "border-[#5B21B6] bg-[#F3EFFF] text-[#4C1D95]" : "border-transparent bg-[#F5F2FA] text-[#24133F]"
                        }`}
                      >
                        <span className={on ? "text-[#5B21B6]" : "text-[#8B5CF6]"}><PinIcon size={20} /></span>
                        <span className="flex-1">{location}</span>
                        <span className={`grid h-6 w-6 place-items-center rounded-full border-2 ${on ? "border-[#5B21B6] bg-[#5B21B6] text-white" : "border-[#CFC6E3] bg-white"}`}>
                          {on && <CheckIcon size={12} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {subStep === 4 && (
                <div className="grid grid-cols-2 gap-2.5">
                  {CATEGORIES.map((category) => {
                    const on = formData.categories.includes(category);
                    return (
                      <button
                        type="button"
                        key={category}
                        onClick={() => toggleCategory(category)}
                        aria-pressed={on}
                        className={`relative flex min-h-14 min-w-0 items-center gap-2.5 rounded-2xl border-2 px-3 text-left transition active:scale-[.98] ${
                          on ? "border-[#5B21B6] bg-[#F3EFFF] text-[#4C1D95]" : "border-transparent bg-[#F5F2FA] text-[#24133F]"
                        }`}
                      >
                        <span className="text-2xl leading-none" aria-hidden>{CATEGORY_EMOJI[category]}</span>
                        <span className="min-w-0 flex-1 text-[13px] font-medium leading-tight">{category}</span>
                        {on && <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-[#5B21B6] text-white"><CheckIcon size={11} /></span>}
                      </button>
                    );
                  })}
                </div>
              )}

              {subStep === 5 && (
                <div className="rounded-3xl bg-[#F5F2FA] p-5">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#0088cc] text-white"><TelegramIcon size={26} /></span>
                  <ul className="mt-5 space-y-3.5">
                    {[
                      { icon: <BellIcon />, text: "Instant alerts for new buyer messages" },
                      { icon: <ChatIcon />, text: "Buyer messages land in your chat" },
                      { icon: <CheckIcon size={18} />, text: "Reply on Telegram or from your seller inbox" },
                    ].map((row) => (
                      <li key={row.text} className="flex items-center gap-3 text-sm font-medium">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-[#5B21B6]">{row.icon}</span>
                        {row.text}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5 text-[13px] leading-5 text-slate-500">
                    Buyer messages will also appear in your seller dashboard. You can link Telegram after creating your account.
                  </p>
                </div>
              )}

              {subStep === 6 && (
                <>
                  <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#F5F2FA] p-1" role="group" aria-label="Sign-in method">
                    {(["google", "email"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => { setCredentialMethod(m); setError(""); }}
                        aria-pressed={credentialMethod === m}
                        className={`h-12 [@media(max-height:700px)]:h-11 rounded-xl text-[13px] font-semibold transition-colors ${
                          credentialMethod === m ? "bg-white text-[#4C1D95] shadow-sm" : "text-slate-600"
                        }`}
                      >
                        {m === "google" ? "Google" : "Email"}
                      </button>
                    ))}
                  </div>

                  {credentialMethod === "google" ? (
                    <div className="flex justify-center py-2">
                      <GoogleButton onCredential={(credential) => setGoogleCredential(credential)} />
                    </div>
                  ) : (
                    <>
                      <Field id="seller-signup-name" label="Your name" icon={<UserIcon />} valid={formData.fullName.trim().length >= 2}>
                        <input id="seller-signup-name" autoComplete="name" enterKeyHint="next" value={formData.fullName} onChange={(e) => updateField("fullName", e.target.value)} className={inputClass} placeholder="Your full name" />
                      </Field>

                      <Field id="seller-signup-email" label="Email address" icon={<MailIcon />} valid={isValidEmail(formData.email)}>
                        <input id="seller-signup-email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" enterKeyHint="next" value={formData.email} onChange={(e) => updateField("email", e.target.value)} className={inputClass} placeholder="you@example.com" />
                      </Field>

                      <div>
                        <Field id="seller-signup-password" label="Password" icon={<LockIcon />} valid={false}>
                          <input id="seller-signup-password" type={showPassword ? "text" : "password"} autoComplete="new-password" enterKeyHint="next" value={formData.password} onChange={(e) => updateField("password", e.target.value)} className={inputClass} placeholder="At least 8 characters" />
                          <button type="button" onClick={() => setShowPassword((p) => !p)} className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-slate-500 active:bg-slate-100" aria-label={showPassword ? "Hide password" : "Show password"}>
                            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                          </button>
                        </Field>
                        {formData.password && (
                          <div className="mt-2.5 flex items-center gap-3">
                            <div className="grid flex-1 grid-cols-4 gap-1.5">
                              {[1, 2, 3, 4].map((n) => <span key={n} className={`h-1.5 rounded-full ${passwordScore >= n ? passwordColor : "bg-slate-200"}`} />)}
                            </div>
                            <span className="w-12 text-right text-xs font-medium text-slate-500">{passwordLabel}</span>
                          </div>
                        )}
                      </div>

                      <Field id="seller-signup-confirm" label="Confirm password" icon={<LockIcon />} valid={confirmPassword.length > 0 && formData.password === confirmPassword}>
                        <input id="seller-signup-confirm" type={showPassword ? "text" : "password"} autoComplete="new-password" enterKeyHint="done" value={confirmPassword} onChange={(e) => { setConfirmPassword(e.target.value); setError(""); }} className={`${inputClass} pr-14`} placeholder="Re-enter your password" />
                      </Field>
                    </>
                  )}

                  <p className="text-center text-[11px] leading-4 text-slate-500">
                    By creating an account, you agree to Koombo&apos;s{" "}
                    <a href="#" className="font-semibold text-[#5B21B6]">Terms of Service</a> and{" "}
                    <a href="#" className="font-semibold text-[#5B21B6]">Privacy Policy</a>.
                  </p>
                </>
              )}

              {subStep === 7 && (
                <div className="rounded-3xl bg-[#F5F2FA] p-5">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#0088cc] text-white"><TelegramIcon size={26} /></span>
                  <h2 className="mt-4 text-lg font-bold">Get buyer messages even when Koombo is closed</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Connect your Telegram account to receive buyer messages right away. Your messages will still be saved and shown in the seller dashboard.
                  </p>
                  <button
                    type="button"
                    onClick={() => void connectTelegramForSeller()}
                    disabled={isSubmitting || telegramConnected}
                    className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0088cc] px-4 text-sm font-bold text-white disabled:opacity-60"
                  >
                    {isSubmitting && <Spinner />}
                    {telegramConnected ? "Telegram connected" : "Connect Telegram"}
                  </button>
                  <p className="mt-3 text-center text-xs leading-5 text-slate-500">
                    Telegram will open. Tap <strong>Start</strong> in the Koombo bot to finish linking. You can skip this and connect later from your dashboard.
                  </p>
                  {telegramNotice && <p role="status" className="mt-3 text-sm font-semibold text-[#5B21B6]">{telegramNotice}</p>}
                </div>
              )}
            </div>
          </div>
        </main>

        {/* ===== BOTTOM ACTION BAR (thumb zone, safe-area aware) ===== */}
        <footer className="sticky bottom-0 z-20 border-t border-[#EFEAF7] bg-white/95 px-5 pt-3 backdrop-blur pb-[max(.75rem,env(safe-area-inset-bottom))] min-[380px]:px-6">
          {error && (
            <p role="alert" className="mb-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-center text-[13px] font-medium leading-5 text-red-600">{error}</p>
          )}
          <button
            type="button"
            onClick={handleSubStepNext}
            disabled={isSubmitting}
            className={`inline-flex h-14 w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-6 text-[15px] font-semibold text-white [@media(max-height:700px)]:h-12 shadow-[0_12px_28px_-10px_rgba(91,33,182,.7)] transition active:scale-[.98] disabled:cursor-not-allowed ${
              ready ? "bg-[#5B21B6]" : "bg-[#5B21B6]/55"
            }`}
          >
            {isSubmitting && <Spinner />}
            {subStep < 6 ? "Next" : subStep === 6 ? "Create account" : "Continue to dashboard"}
          </button>
        </footer>
      </div>
    </div>
  );
}