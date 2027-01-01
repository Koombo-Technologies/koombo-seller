
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { io } from "socket.io-client";
import SellerPwaSettings from "../../../components/SellerPwaSettings";
import { getApiBaseUrl } from "../../../../lib/auth-config";
import {
  clearSellerOfflineData,
  clearQueuedSellerProfile,
  clearQueuedMessagingConsent,
  loadQueuedSellerProfile,
  loadSellerDashboardCache,
  enqueueSellerReply,
  loadQueuedSellerReplies,
  loadQueuedMessagingConsent,
  removeQueuedSellerReply,
  saveQueuedSellerProfile,
  saveQueuedMessagingConsent,
  saveSellerDashboardCache,
  type CachedSellerNotification,
  clearQueuedNotificationReads,
  enqueueNotificationRead,
  loadQueuedNotificationReads,
  loadSellerNotificationsCache,
  saveSellerNotificationsCache,
} from "../../../../lib/seller-offline-store";

type SellerProfile = {
  id?: string;
  _id?: string;
  fullName?: string;
  businessName?: string;
  email?: string;
  phone?: string;
  bio?: string;
  location?: string;
  categories?: string[];
  status?: string;
  verificationReason?: string;
  verificationReviewedAt?: string | null;
  messagingConsent?: "requested" | "enabled" | "disabled";
  avatarUrl?: string;
  coverUrl?: string;
};

type Listing = {
  _id?: string;
  id?: string;
  title?: string;
  name?: string;
  price?: number;
  status?: string;
  isActive?: boolean;
  stock?: number;
  category?: string;
  createdAt?: string;
  images?: (string | { url?: string })[];
  imageUrl?: string;
  image?: string;
  soldAt?: string;
  updatedAt?: string;
};

type Tab = "Home" | "Messages" | "Listings" | "Orders" | "Profile";

type SellerConversation = {
  conversation: {
    _id: string;
    lastMessageAt?: string;
    listingId: string;
  };
  listingTitle: string;
  lastMessage: {
    senderType: string;
    text?: string;
    createdAt?: string;
  } | null;
};

type InboxMessage = {
  _id?: string;
  clientMutationId?: string;
  senderType: string;
  text?: string;
  createdAt?: string;
  attachments?: string[];
};

type SellerNotification = CachedSellerNotification;

type VerificationDocument = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
};

/* Footer bar on phones and tablets, sidebar on desktop */
const NAV: { key: Tab; label: string; icon: string }[] = [
  { key: "Home", label: "Home", icon: "Home" },
  { key: "Listings", label: "Products", icon: "Listings" },
  { key: "Orders", label: "Orders", icon: "Orders" },
  { key: "Messages", label: "Messages", icon: "Messages" },
  { key: "Profile", label: "Profile", icon: "Profile" },
];

const money = (value: number) =>
  `GH₵${Number(value || 0).toLocaleString("en-GH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const initials = (value: string) =>
  value
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "KS";

const getToken = () =>
  (typeof window !== "undefined" &&
    (localStorage.getItem("seller_token") ||
      localStorage.getItem("token"))) ||
  "";

const clearSession = () =>
  [
    "seller_token",
    "token",
    "seller_id",
    "sellerId",
    "koombo_seller_session",
  ].forEach((k) => localStorage.removeItem(k));

/* Shrinks images before upload */
async function compressImage(
  file: File,
  maxSize = 1280
): Promise<Blob> {
  const bitmap = await createImageBitmap(file);

  const scale = Math.min(
    1,
    maxSize / Math.max(bitmap.width, bitmap.height)
  );

  const canvas = document.createElement("canvas");

  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  canvas
    .getContext("2d")
    ?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) =>
        b
          ? resolve(b)
          : reject(new Error("Could not process image.")),
      "image/jpeg",
      0.82
    )
  );
}

const ICONS: Record<string, string> = {
  Home: "M3.5 10.8 12 3.5l8.5 7.3V20h-5v-6h-7v6h-5z",

  Messages:
    "M21 11.5a8.4 8.4 0 0 1-9 8.5 9.5 9.5 0 0 1-4-.9L3 21l1.9-4.7A8.2 8.2 0 0 1 3 11.5 8.5 8.5 0 1 1 21 11.5z",

  Listings:
    "M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z",

  Orders:
    "M5.5 8h13l-1 12.5h-11zM8.5 8V7a3.5 3.5 0 0 1 7 0v1",

  Profile:
    "M12 12.2a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4zM4 20.5c.5-3.8 3.6-6 8-6s7.5 2.2 8 6z",

  Plus: "M12 5v14M5 12h14",

  Bell:
    "M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M10 21h4",

  Insights:
    "M4 20v-6h3v6zM10.5 20V9h3v11zM17 20V4h3v16z",

  Search:
    "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5",

  Store:
    "M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16",
};

function Icon({
  name,
  className = "h-5 w-5",
  active = false,
}: {
  name: string;
  className?: string;
  active?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={active ? "currentColor" : "none"}
      fillOpacity={0.2}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setValue(target);
      return;
    }

    let raf = 0;
    const start = performance.now();

    const tick = (t: number) => {
      const p = Math.min(
        1,
        Math.max(0, (t - start) / duration)
      );

      setValue(target * (1 - Math.pow(1 - p, 3)));

      if (p < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

const CSS = `
.rise {
  animation: rise .5s cubic-bezier(.2,.9,.3,1.15) both;
  animation-delay: calc(var(--i, 0) * 60ms);
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(18px) scale(.95);
  }
}

.shine {
  background: linear-gradient(100deg,#eee 40%,#f8f8f8 50%,#eee 60%) 0 0/200% 100%;
  animation: shine 1.2s linear infinite;
}

@keyframes shine {
  to {
    background-position: -200% 0;
  }
}

.kd button,
.kd a,
.kd label {
  transition: transform .2s cubic-bezier(.3,1.6,.5,1),
    background-color .2s,
    color .2s;
  -webkit-tap-highlight-color: transparent;
}

.kd button:active,
.kd a:active,
.kd label:active {
  transform: scale(.94);
}

.kd :focus-visible {
  outline: 3px solid #5420A8;
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .kd * {
    animation: none !important;
    transition: none !important;
  }
}
`;

const box =
  "rounded-3xl bg-white shadow-[0_6px_24px_rgba(0,0,0,.09)]";

const solid =
  "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-0 bg-[#5420A8] px-5 text-[15px] font-bold text-white no-underline disabled:opacity-60";

const field =
  "w-full rounded-xl border border-[#CFC8E0] bg-white px-3 py-3 text-[16px] text-[#1E1033]";

function Avatar({
  src,
  label,
  size = "h-11 w-11",
}: {
  src?: string;
  label: string;
  size?: string;
}) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className={`${size} shrink-0 rounded-2xl bg-white object-cover`}
    />
  ) : (
    <div
      className={`grid ${size} shrink-0 place-items-center rounded-2xl bg-[#1E1033] text-[15px] font-bold text-white`}
    >
      {initials(label)}
    </div>
  );
}

/* Pinterest-style pin: photo first, details underneath */
function ListingCard({
  listing,
  index,
}: {
  listing: Listing;
  index: number;
}) {
  const title =
    listing.title || listing.name || "Untitled listing";

  const status =
    listing.status || (listing.isActive ? "active" : "draft");

  const first = listing.images?.[0];

  const photo =
    (typeof first === "string" ? first : first?.url) ||
    listing.imageUrl ||
    listing.image;

  const shape = [
    "aspect-[3/4]",
    "aspect-square",
    "aspect-[4/5]",
  ][index % 3];

  const tint = [
    "bg-[#EFE8FB]",
    "bg-[#DDF3F4]",
    "bg-[#FFF0D6]",
    "bg-[#FDE7EC]",
  ][index % 4];

  return (
    <article
      className="rise mb-4 break-inside-avoid"
      style={{
        animationDelay: `${Math.min(index, 8) * 60}ms`,
      }}
    >
      <div
        className={`relative overflow-hidden rounded-[20px] ${shape} ${tint}`}
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="grid h-full place-items-center text-[44px] font-extrabold text-[#5420A8]/40">
            {title[0]?.toUpperCase()}
          </span>
        )}

        <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold capitalize shadow-sm">
          {status.replace(/_/g, " ")}
        </span>
      </div>

      <h3 className="m-0 mt-2 line-clamp-2 break-words text-[14px] font-semibold leading-snug">
        {title}
      </h3>

      <p className="m-0 text-[13px] text-[#717171]">
        {listing.category || "Other"}, {listing.stock ?? 0} in stock
      </p>

      <p className="m-0 break-words text-[clamp(14px,4.4vw,17px)] font-bold">
        {money(Number(listing.price || 0))}
      </p>
    </article>
  );
}

const soldTime = (l: Listing) =>
  new Date(
    l.soldAt || l.updatedAt || l.createdAt || 0
  ).getTime();

/* Seven points covering the last `days` days, compared with the period before */
function buildSales(sold: Listing[], days: number) {
  const now = Date.now();
  const span = days * 86400000;

  const values: number[] = Array(7).fill(0);

  let previous = 0;

  sold.forEach((l) => {
    const age = now - soldTime(l);

    if (age >= 0 && age < span) {
      values[6 - Math.floor((age / span) * 7)] += Number(
        l.price || 0
      );
    } else if (age >= span && age < span * 2) {
      previous += Number(l.price || 0);
    }
  });

  const total = values.reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...values);

  const points = values.map((v, i) => [
    7 + i * 51,
    88 - (v / max) * 78,
  ]);

  const line = points
    .map(([x, y], i) =>
      i
        ? `C${x - 25} ${points[i - 1][1]} ${x - 25} ${y} ${x} ${y}`
        : `M${x} ${y}`
    )
    .join(" ");

  const labels = values.map((_, i) =>
    new Date(
      now - ((6 - i) * span) / 7
    ).toLocaleDateString(
      "en-GB",
      days === 7
        ? { weekday: "short" }
        : { day: "numeric", month: "short" }
    )
  );

  return {
    points,
    line,
    labels,
    total,
    change: previous
      ? Math.round(((total - previous) / previous) * 100)
      : null,
  };
}

export default function SellerDashboardPage() {
  const params = useParams<{ sellerId: string }>();
  const router = useRouter();

  const sellerId = String(params?.sellerId || "");

  const scrollRef = useRef<HTMLDivElement>(null);

  const [tab, setTab] = useState<Tab>("Home");

  const [seller, setSeller] = useState<SellerProfile | null>(
    null
  );

  const [listings, setListings] = useState<Listing[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [offlineSnapshot, setOfflineSnapshot] = useState(false);
  const [online, setOnline] = useState(true);

  const [greeting, setGreeting] = useState("Welcome back");

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [uploading, setUploading] = useState<
    "avatar" | "cover" | null
  >(null);

  const [notice, setNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    businessName: "",
    phone: "",
    location: "",
    bio: "",
  });

  const [formCategories, setFormCategories] = useState<
    string[]
  >([]);

  const [newCategory, setNewCategory] = useState("");

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");

  const [range, setRange] = useState(7);

  const [conversations, setConversations] = useState<
    SellerConversation[]
  >([]);

  const [selectedConversationId, setSelectedConversationId] =
    useState("");

  const [conversationMessages, setConversationMessages] =
    useState<InboxMessage[]>([]);

  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const [unreadMessages, setUnreadMessages] = useState(0);
  const [messageAlert, setMessageAlert] = useState("");
  const [messagingSaving, setMessagingSaving] = useState(false);
  const [notifications, setNotifications] = useState<SellerNotification[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [verificationDocuments, setVerificationDocuments] = useState<VerificationDocument[]>([]);
  const [verificationUploading, setVerificationUploading] = useState(false);
  const [verificationUploadError, setVerificationUploadError] = useState("");

  const seenMessageTimes = useMemo(
    () => new Map<string, string>(),
    []
  );

  useEffect(() => {
    let active = true;
    let syncing = false;
    const syncQueuedProfile = async () => {
      const token = getToken();
      if (!navigator.onLine || !token || !sellerId || syncing) return;
      syncing = true;
      try {
        const queued = await loadQueuedSellerProfile(token, sellerId);
        if (queued) {
          const response = await fetch(`${getApiBaseUrl()}/api/sellers/auth/profile`, {
            method: "PATCH",
            credentials: "include",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify(queued),
          });
          const data = await response.json().catch(() => null);
          if (response.status === 401) {
            clearSession();
            await clearSellerOfflineData(sellerId).catch(() => undefined);
            if (active) router.replace("/seller/signin");
            return;
          }
          if (!response.ok) throw new Error(data?.error || "Saved profile changes could not sync yet.");
          await clearQueuedSellerProfile(sellerId).catch(() => undefined);
          const nextSeller = data?.seller || { ...seller, ...queued };
          if (active) setSeller(nextSeller);
          await saveSellerDashboardCache(token, sellerId, nextSeller, listings).catch(() => undefined);
        }

        const queuedConsent = await loadQueuedMessagingConsent(token, sellerId);
        if (queuedConsent) {
          const response = await fetch(`${getApiBaseUrl()}/api/sellers/auth/messaging-consent`, {
            method: "PATCH",
            credentials: "include",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ messagingConsent: queuedConsent }),
          });
          const data = await response.json().catch(() => null);
          if (response.status === 401) {
            clearSession();
            await clearSellerOfflineData(sellerId).catch(() => undefined);
            if (active) router.replace("/seller/signin");
            return;
          }
          if (!response.ok) throw new Error(data?.error || "Saved messaging choice could not sync yet.");
          await clearQueuedMessagingConsent(sellerId).catch(() => undefined);
          const nextSeller = { ...(seller || {}), messagingConsent: data.messagingConsent };
          if (active) setSeller(nextSeller);
          await saveSellerDashboardCache(token, sellerId, nextSeller, listings).catch(() => undefined);
        }

        const queuedReplies = await loadQueuedSellerReplies(token, sellerId) || [];
        for (const queuedReply of queuedReplies) {
          const response = await fetch(`${getApiBaseUrl()}/api/sellers/conversations/${encodeURIComponent(queuedReply.conversationId)}/reply`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ text: queuedReply.text, clientMutationId: queuedReply.clientMutationId }),
          });
          const data = await response.json().catch(() => null);
          if (response.status === 401) {
            clearSession();
            await clearSellerOfflineData(sellerId).catch(() => undefined);
            if (active) router.replace("/seller/signin");
            return;
          }
          if (!response.ok) throw new Error(data?.error || "A saved message could not sync yet.");
          await removeQueuedSellerReply(token, sellerId, queuedReply.clientMutationId).catch(() => undefined);
          if (active && selectedConversationId === queuedReply.conversationId && data?.message) {
            setConversationMessages((current) => current.map((message) => message.clientMutationId === queuedReply.clientMutationId ? data.message : message));
          }
        }
        if (active && (queued || queuedConsent || queuedReplies.length)) {
          setOfflineSnapshot(false);
          setNotice({ type: "ok", text: "Your saved changes are synced." });
        }
      } catch {
        // Keep the encrypted outbox item and retry on the next online/focus event.
      } finally {
        syncing = false;
      }
    };
    window.addEventListener("online", syncQueuedProfile);
    window.addEventListener("focus", syncQueuedProfile);
    if (navigator.onLine) void syncQueuedProfile();
    return () => {
      active = false;
      window.removeEventListener("online", syncQueuedProfile);
      window.removeEventListener("focus", syncQueuedProfile);
    };
  }, [router, sellerId, seller, listings, selectedConversationId]);

  useEffect(() => {
    const hour = new Date().getHours();

    setGreeting(
      hour < 12
        ? "Good morning"
        : hour < 17
          ? "Good afternoon"
          : "Good evening"
    );
  }, []);

  useEffect(() => {
    const updateConnectivity = () => {
      setOnline(navigator.onLine);
      if (!navigator.onLine && seller) setOfflineSnapshot(true);
    };
    updateConnectivity();
    window.addEventListener("online", updateConnectivity);
    window.addEventListener("offline", updateConnectivity);
    return () => {
      window.removeEventListener("online", updateConnectivity);
      window.removeEventListener("offline", updateConnectivity);
    };
  }, [seller]);

  useEffect(() => {
    const requestedTab = new URLSearchParams(
      window.location.search
    ).get("tab");

    if (
      requestedTab === "Messages" ||
      requestedTab === "Listings" ||
      requestedTab === "Orders" ||
      requestedTab === "Profile"
    ) {
      setTab(requestedTab);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const fragmentToken = new URLSearchParams(
      window.location.hash.replace(/^#/, "")
    ).get("seller_token");

    const token = fragmentToken || getToken();

    if (!token) {
      router.replace("/seller/signin");
      return;
    }

    if (fragmentToken) {
      localStorage.setItem("seller_token", fragmentToken);
      localStorage.setItem("token", fragmentToken);

      window.history.replaceState(
        null,
        "",
        window.location.pathname
      );
    }

    if (!localStorage.getItem("seller_id") && sellerId) {
      localStorage.setItem("seller_id", sellerId);
    }

    const options: RequestInit = {
      credentials: "include",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };

    const load = async () => {
      let hasCachedDashboard = false;
      try {
        const cached = await loadSellerDashboardCache(token, sellerId);
        if (cached?.seller && Array.isArray(cached.listings) && active) {
          const cachedSeller = cached.seller as SellerProfile;
          const cachedSellerId = String(cachedSeller.id || cachedSeller._id || "");
          if (cachedSellerId === sellerId) {
            hasCachedDashboard = true;
            setSeller(cachedSeller);
            setListings(cached.listings as Listing[]);
            if (cachedSeller.messagingConsent === "disabled") setTab("Profile");
            setOfflineSnapshot(!navigator.onLine);
            setLoading(false);
          }
        }
      } catch {
        // No local snapshot yet; the online request below remains authoritative.
      }

      if (!navigator.onLine) {
        if (!hasCachedDashboard && active) setError("This dashboard has not been saved on this device yet. Connect once to load it for offline use.");
        if (active) setLoading(false);
        return;
      }

      try {
        const dash = await fetch(
          `${getApiBaseUrl()}/api/sellers/auth/dashboard`,
          options
        );

        if (!dash.ok) {
          const data = await dash.json().catch(() => null);

          if (dash.status === 401) {
            clearSession();
            await clearSellerOfflineData(sellerId).catch(() => undefined);
            router.replace("/seller/signin");
            return;
          }

          throw new Error(
            data?.error || "Seller sign-in is required."
          );
        }

        const found =
          (await dash.json())?.seller || null;

        const canonicalId = String(
          found?.id || found?._id || sellerId
        );

        if (canonicalId && canonicalId !== sellerId) {
          localStorage.setItem("seller_id", canonicalId);
          localStorage.setItem("sellerId", canonicalId);

          window.history.replaceState(
            null,
            "",
            `/seller/dashboard/${encodeURIComponent(canonicalId)}`
          );
        }

        if (!active) return;
        setSeller(found);
        setTab((current) => current === "Messages" && found?.messagingConsent === "disabled" ? "Profile" : current);

        const listingUrl = (page: number) =>
          `/api/listings?sellerId=${encodeURIComponent(canonicalId)}&limit=200&page=${page}`;
        const list = await fetch(listingUrl(1), options);
        const listingData = await list.json().catch(() => null);
        if (!list.ok) {
          if (list.status === 401) {
            clearSession();
            await clearSellerOfflineData(sellerId).catch(() => undefined);
            router.replace("/seller/signin");
            return;
          }
          throw new Error(listingData?.error || "Unable to load your listings.");
        }

        const firstPage = Array.isArray(listingData?.data) ? listingData.data : [];
        const pages = Math.max(1, Number(listingData?.pages) || 1);
        const remainingPages = await Promise.all(
          Array.from({ length: pages - 1 }, (_, index) =>
            fetch(listingUrl(index + 2), options).then(async (response) => {
              const data = await response.json().catch(() => null);
              if (!response.ok) {
                throw new Error(data?.error || "Unable to load all of your listings.");
              }
              return Array.isArray(data?.data) ? data.data : [];
            })
          )
        );
        const nextListings = firstPage.concat(...remainingPages);
        if (!active) return;
        setListings(nextListings);
        setOfflineSnapshot(false);
        setError("");
        await saveSellerDashboardCache(token, canonicalId, found, nextListings).catch(() => undefined);
      } catch (cause) {
        if (active && !hasCachedDashboard) {
          setError(cause instanceof Error ? cause.message : "Unable to load your seller dashboard.");
        } else if (active) {
          setOfflineSnapshot(true);
          setError("");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => { active = false; };
  }, [router, sellerId]);

  useEffect(() => {
    if (!online || !offlineSnapshot || !sellerId) return;
    let active = true;
    const refreshCachedDashboard = async () => {
      const token = getToken();
      if (!token) return;
      const options: RequestInit = {
        credentials: "include",
        headers: { Authorization: `Bearer ${token}` },
      };
      try {
        const [dashboardResponse, listingsResponse] = await Promise.all([
          fetch(`${getApiBaseUrl()}/api/sellers/auth/dashboard`, options),
          fetch(`/api/listings?sellerId=${encodeURIComponent(sellerId)}&limit=200&page=1`, options),
        ]);
        if (dashboardResponse.status === 401 || listingsResponse.status === 401) {
          clearSession();
          await clearSellerOfflineData(sellerId).catch(() => undefined);
          if (active) router.replace("/seller/signin");
          return;
        }
        const [dashboardData, listingData] = await Promise.all([
          dashboardResponse.json().catch(() => null),
          listingsResponse.json().catch(() => null),
        ]);
        if (!dashboardResponse.ok || !listingsResponse.ok) return;
        const freshSeller = dashboardData?.seller as SellerProfile | null;
        const firstPage = Array.isArray(listingData?.data) ? listingData.data as Listing[] : [];
        const pageCount = Math.max(1, Number(listingData?.pages) || 1);
        const otherPages = await Promise.all(Array.from({ length: pageCount - 1 }, (_, index) =>
          fetch(`/api/listings?sellerId=${encodeURIComponent(sellerId)}&limit=200&page=${index + 2}`, options)
            .then(async (response) => {
              if (!response.ok) throw new Error("Could not refresh all saved listings.");
              const page = await response.json().catch(() => null);
              return Array.isArray(page?.data) ? page.data as Listing[] : [];
            })
        ));
        const freshListings = firstPage.concat(...otherPages);
        if (!freshSeller || !active) return;
        setSeller(freshSeller);
        setListings(freshListings);
        setOfflineSnapshot(false);
        setError("");
        await saveSellerDashboardCache(token, sellerId, freshSeller, freshListings).catch(() => undefined);
      } catch {
        // Continue showing the saved dashboard; another focus/online event can retry.
      }
    };
    void refreshCachedDashboard();
    return () => { active = false; };
  }, [online, offlineSnapshot, router, sellerId]);

  useEffect(() => {
    let active = true;
    const token = getToken();
    if (!token || !sellerId || !online) return;
    void fetch(`${getApiBaseUrl()}/api/sellers/auth/verification/documents`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}` },
    }).then(async (response) => {
      const result = await response.json().catch(() => null);
      if (active && response.ok && Array.isArray(result?.data)) setVerificationDocuments(result.data);
    }).catch(() => {});
    return () => { active = false; };
  }, [sellerId, online]);

  useEffect(() => {
    let active = true;
    const token = getToken();
    if (!token || !sellerId) return;
    const knownIds = new Set<string>();
    let socket: ReturnType<typeof io> | null = null;

    const cache = (items: SellerNotification[]) => {
      void saveSellerNotificationsCache(token, sellerId, items).catch(() => undefined);
    };

    const loadNotifications = async () => {
      const cached = await loadSellerNotificationsCache(token, sellerId).catch(() => null);
      if (cached && active) {
        cached.forEach((item) => knownIds.add(item._id));
        setNotifications(cached);
        setUnreadNotifications(cached.filter((item) => !item.readAt).length);
      }
      if (!navigator.onLine || !active) return;

      try {
        await fetch(`${getApiBaseUrl()}/api/sellers/auth/notifications/initialize`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
        const response = await fetch(`${getApiBaseUrl()}/api/sellers/auth/notifications?limit=50`, {
          cache: "no-store",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error("Notification history is unavailable.");
        const result = await response.json();
        if (!active) return;
        const items: SellerNotification[] = Array.isArray(result?.data) ? result.data : [];
        items.forEach((item) => knownIds.add(item._id));
        setNotifications(items);
        setUnreadNotifications(Number(result?.unreadCount) || 0);
        setNotificationError("");
        cache(items);

        const queuedReads = await loadQueuedNotificationReads(token, sellerId).catch(() => null) || [];
        let allQueuedReadsSynced = true;
        for (const notificationId of queuedReads) {
          const readResponse = await fetch(`${getApiBaseUrl()}/api/sellers/auth/notifications/${encodeURIComponent(notificationId)}/read`, {
            method: "PATCH",
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => null);
          if (!readResponse?.ok) allQueuedReadsSynced = false;
        }
        if (allQueuedReadsSynced && queuedReads.length) {
          await clearQueuedNotificationReads(sellerId).catch(() => undefined);
          const refreshed = await fetch(`${getApiBaseUrl()}/api/sellers/auth/notifications?limit=50`, {
            cache: "no-store",
            headers: { Authorization: `Bearer ${token}` },
          }).then((response) => response.ok ? response.json() : null).catch(() => null);
          if (active && Array.isArray(refreshed?.data)) {
            const syncedItems: SellerNotification[] = refreshed.data;
            setNotifications(syncedItems);
            setUnreadNotifications(Number(refreshed.unreadCount) || 0);
            cache(syncedItems);
          }
        }
      } catch {
        if (active && !cached) setNotificationError("Notifications will load when you are back online.");
      }
    };

    const onNewNotification = (notification: SellerNotification) => {
      if (!notification?._id || knownIds.has(notification._id)) return;
      knownIds.add(notification._id);
      setNotifications((current) => {
        const next = [notification, ...current.filter((item) => item._id !== notification._id)].slice(0, 100);
        cache(next);
        return next;
      });
      if (!notification.readAt) setUnreadNotifications((count) => count + 1);
    };

    const onOnline = () => { void loadNotifications(); };
    void loadNotifications();
    window.addEventListener("online", onOnline);

    if (navigator.onLine) {
      socket = io(getApiBaseUrl(), { auth: { token }, transports: ["websocket", "polling"] });
      socket.on("notification:new", onNewNotification);
      socket.on("seller:verification-updated", (update: { sellerId?: string; status?: string; reason?: string; reviewedAt?: string }) => {
        if (String(update?.sellerId || "") !== sellerId || !update.status) return;
        setSeller((current) => current ? { ...current, status: update.status, verificationReason: update.reason || "", verificationReviewedAt: update.reviewedAt || null } : current);
      });
    }

    return () => {
      active = false;
      window.removeEventListener("online", onOnline);
      socket?.disconnect();
    };
  }, [online, sellerId, seller?.id, seller?._id]);

  // Keep the seller inbox fresh while the dashboard is open.
  useEffect(() => {
    let active = true;
    let initialized = false;

    const refreshInbox = async () => {
      const token = getToken();

      if (!token || seller?.messagingConsent === "disabled" || !navigator.onLine) return;

      try {
        const response = await fetch(
          `${getApiBaseUrl()}/api/sellers/conversations?limit=20`,
          {
            cache: "no-store",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) return;

        const data = await response.json();

        const items: SellerConversation[] =
          Array.isArray(data?.data) ? data.data : [];

        if (!active) return;

        let freshCount = 0;

        for (const item of items) {
          const id = item.conversation?._id;
          const latest = item.lastMessage;

          if (!id || !latest || latest.senderType !== "buyer") {
            continue;
          }

          const stamp =
            latest.createdAt ||
            item.conversation.lastMessageAt ||
            "";

          const previous = seenMessageTimes.get(id);

          if (initialized && stamp && stamp !== previous) {
            freshCount += 1;
          }

          seenMessageTimes.set(id, stamp);
        }

        if (freshCount) {
          setUnreadMessages((count) => count + freshCount);

          setMessageAlert(
            freshCount === 1
              ? "New buyer message received."
              : `${freshCount} new buyer messages received.`
          );
        }

        setConversations(items);

        initialized = true;
      } catch {
        // A temporary network error should not interrupt the dashboard.
      }
    };

    void refreshInbox();

    const timer = window.setInterval(
      () => void refreshInbox(),
      4000
    );

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [seenMessageTimes, seller?.messagingConsent]);

  useEffect(() => {
    if (!selectedConversationId || seller?.messagingConsent === "disabled" || !navigator.onLine) {
      setConversationMessages([]);
      return;
    }

    let active = true;

    const refreshMessages = async () => {
      try {
        const response = await fetch(
          `${getApiBaseUrl()}/api/sellers/conversations/${encodeURIComponent(selectedConversationId)}/messages?limit=100`,
          {
            cache: "no-store",
            headers: {
              Authorization: `Bearer ${getToken()}`,
            },
          }
        );

        const data = await response.json().catch(() => null);

        if (active && response.ok) {
          setConversationMessages(
            Array.isArray(data?.messages)
              ? data.messages
              : []
          );
        }
      } catch {
        // Retry on the next poll.
      }
    };

    void refreshMessages();

    const timer = window.setInterval(
      () => void refreshMessages(),
      4000
    );

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [selectedConversationId, seller?.messagingConsent, online]);

  // Each tab starts at the top of the scrolling area.
  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
  }, [tab]);

  function openMessages() {
    if (seller?.messagingConsent === "disabled") return;
    setTab("Messages");
    setUnreadMessages(0);
    setMessageAlert("");
  }

  async function markNotificationRead(notification: SellerNotification) {
    if (notification.readAt) return;
    const token = getToken();
    const readAt = new Date().toISOString();
    const next = notifications.map((item) => item._id === notification._id ? { ...item, readAt } : item);
    setNotifications(next);
    setUnreadNotifications((count) => Math.max(0, count - 1));
    if (token) void saveSellerNotificationsCache(token, sellerId, next).catch(() => undefined);

    if (!token || !navigator.onLine) {
      if (token) await enqueueNotificationRead(token, sellerId, notification._id).catch(() => undefined);
      return;
    }
    const response = await fetch(`${getApiBaseUrl()}/api/sellers/auth/notifications/${encodeURIComponent(notification._id)}/read`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => null);
    if (!response?.ok) await enqueueNotificationRead(token, sellerId, notification._id).catch(() => undefined);
  }

  async function markAllNotificationsRead() {
    const token = getToken();
    const unread = notifications.filter((item) => !item.readAt);
    if (!unread.length) return;
    const readAt = new Date().toISOString();
    const next = notifications.map((item) => item.readAt ? item : { ...item, readAt });
    setNotifications(next);
    setUnreadNotifications(0);
    if (token) void saveSellerNotificationsCache(token, sellerId, next).catch(() => undefined);
    if (!token || !navigator.onLine) {
      if (token) await Promise.all(unread.map((item) => enqueueNotificationRead(token, sellerId, item._id).catch(() => undefined)));
      return;
    }
    const response = await fetch(`${getApiBaseUrl()}/api/sellers/auth/notifications/read-all`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => null);
    if (!response?.ok && token) {
      await Promise.all(unread.map((item) => enqueueNotificationRead(token, sellerId, item._id).catch(() => undefined)));
    }
  }

  async function uploadVerificationDocument(file?: File) {
    if (!file) return;
    setVerificationUploadError("");
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
      setVerificationUploadError('Choose a PDF, JPG or PNG document.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setVerificationUploadError('Verification documents must be 5 MB or smaller.');
      return;
    }
    const token = getToken();
    if (!token || !navigator.onLine) {
      setVerificationUploadError('Connect to the internet to submit a verification document.');
      return;
    }
    setVerificationUploading(true);
    try {
      const body = new FormData();
      body.append('document', file);
      const response = await fetch(`${getApiBaseUrl()}/api/sellers/auth/verification/documents`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to submit your document.');
      setSeller((current) => current ? { ...current, status: result.status || 'pending', verificationReason: '', verificationReviewedAt: null } : current);
      const documentsResponse = await fetch(`${getApiBaseUrl()}/api/sellers/auth/verification/documents`, {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${token}` },
      });
      const documentsResult = await documentsResponse.json().catch(() => null);
      if (documentsResponse.ok && Array.isArray(documentsResult?.data)) setVerificationDocuments(documentsResult.data);
      setNotice({ type: 'ok', text: 'Verification document submitted. Your application is pending review.' });
    } catch (cause) {
      setVerificationUploadError(cause instanceof Error ? cause.message : 'Unable to submit your document.');
    } finally {
      setVerificationUploading(false);
    }
  }

  function startEditing() {
    setForm({
      fullName: seller?.fullName || "",
      businessName: seller?.businessName || "",
      phone: seller?.phone || "",
      location: seller?.location || "",
      bio: seller?.bio || "",
    });

    setFormCategories(seller?.categories || []);
    setNewCategory("");
    setNotice(null);
    setEditing(true);
  }

  function addCategory() {
    const value = newCategory.trim();

    if (
      value &&
      !formCategories.some(
        (c) => c.toLowerCase() === value.toLowerCase()
      ) &&
      formCategories.length < 8
    ) {
      setFormCategories([...formCategories, value]);
    }

    setNewCategory("");
  }

  async function saveProfile() {
    if (
      !form.fullName.trim() ||
      !form.businessName.trim()
    ) {
      setNotice({
        type: "err",
        text: "Your name and shop name are required.",
      });

      return;
    }

    setSaving(true);
    setNotice(null);
    const payload = {
      ...form,
      categories: formCategories,
    };

    try {
      const res = await fetch(
        `${getApiBaseUrl()}/api/sellers/auth/profile`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(
          data?.error || "Could not save your changes."
        );
      }

      setSeller((prev) => ({
        ...(prev || {}),
        ...payload,
        ...(data?.seller || {}),
      }));

      setEditing(false);
      await saveSellerDashboardCache(getToken(), sellerId, { ...(seller || {}), ...payload, ...(data?.seller || {}) }, listings).catch(() => undefined);

      setNotice({
        type: "ok",
        text: "Profile updated.",
      });
    } catch (cause) {
      if (!navigator.onLine || cause instanceof TypeError) {
        try {
          await saveQueuedSellerProfile(getToken(), sellerId, payload);
          const cachedSeller = { ...(seller || {}), ...payload };
          setSeller(cachedSeller);
          setEditing(false);
          setNotice({ type: "ok", text: "Saved securely on this device. It will sync automatically when you’re back online." });
          await saveSellerDashboardCache(getToken(), sellerId, cachedSeller, listings).catch(() => undefined);
        } catch {
          setNotice({ type: "err", text: "Could not securely save changes offline. Reconnect and try again." });
        }
        return;
      }
      setNotice({
        type: "err",
        text:
          cause instanceof Error
            ? cause.message
            : "Could not save your changes.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function updateMessagingConsent(messagingConsent: "enabled" | "disabled") {
    if (messagingSaving) return;
    setMessagingSaving(true);
    setNotice(null);
    try {
      const token = getToken();
      const response = await fetch(`${getApiBaseUrl()}/api/sellers/auth/messaging-consent`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ messagingConsent }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "Could not save your messaging choice.");
      const nextSeller = { ...(seller || {}), messagingConsent: data.messagingConsent };
      setSeller(nextSeller);
      if (messagingConsent === "disabled" && tab === "Messages") setTab("Profile");
      await saveSellerDashboardCache(token, sellerId, nextSeller, listings).catch(() => undefined);
      setNotice({ type: "ok", text: messagingConsent === "enabled" ? "Buyer messages are enabled for your shop." : "Buyer messages are turned off." });
    } catch (cause) {
      if (!navigator.onLine || cause instanceof TypeError) {
        try {
          const token = getToken();
          await saveQueuedMessagingConsent(token, sellerId, messagingConsent);
          const nextSeller = { ...(seller || {}), messagingConsent };
          setSeller(nextSeller);
          if (messagingConsent === "disabled" && tab === "Messages") setTab("Profile");
          await saveSellerDashboardCache(token, sellerId, nextSeller, listings).catch(() => undefined);
          setNotice({ type: "ok", text: "Your choice is saved securely and will sync when you’re back online." });
          return;
        } catch {
          setNotice({ type: "err", text: "Could not securely save your messaging choice offline." });
          return;
        }
      }
      setNotice({ type: "err", text: cause instanceof Error ? cause.message : "Could not save your messaging choice." });
    } finally {
      setMessagingSaving(false);
    }
  }

  async function uploadImage(
    kind: "avatar" | "cover",
    file?: File | null
  ) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setNotice({
        type: "err",
        text: "Please choose an image file.",
      });

      return;
    }

    setUploading(kind);
    setNotice(null);

    try {
      const blob = await compressImage(
        file,
        kind === "cover" ? 1600 : 640
      );

      const body = new FormData();

      body.append("image", blob, `${kind}.jpg`);
      body.append("kind", kind);

      const res = await fetch(
        `${getApiBaseUrl()}/api/sellers/auth/profile/image`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
          body,
        }
      );

      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.url) {
        throw new Error(
          data?.error || "Upload failed. Try again."
        );
      }

      setSeller((prev) => ({
        ...(prev || {}),
        [kind === "avatar" ? "avatarUrl" : "coverUrl"]:
          data.url,
      }));

      setNotice({
        type: "ok",
        text:
          kind === "avatar"
            ? "Shop photo updated."
            : "Cover photo updated.",
      });
    } catch (cause) {
      setNotice({
        type: "err",
        text:
          cause instanceof Error
            ? cause.message
            : "Upload failed.",
      });
    } finally {
      setUploading(null);
    }
  }

  async function signOut() {
    const token = getToken();

    try {
      await fetch(
        `${getApiBaseUrl()}/api/sellers/auth/logout`,
        {
          method: "POST",
          credentials: "include",
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : {},
        }
      );
    } finally {
      await clearSellerOfflineData(sellerId).catch(() => undefined);
      clearSession();
      router.replace("/seller/signin");
    }
  }

  async function sendSellerReply() {
    const text = replyText.trim();

    if (
      !selectedConversationId ||
      !text ||
      sendingReply
    ) {
      return;
    }

    setSendingReply(true);
    const token = getToken();
    const clientMutationId = crypto.randomUUID().replace(/-/g, "");
    const createdAt = new Date().toISOString();

    const queueReply = async () => {
      await enqueueSellerReply(token, sellerId, {
        conversationId: selectedConversationId,
        text,
        clientMutationId,
        createdAt,
      });
      setConversationMessages((messages) => messages.some((message) => message.clientMutationId === clientMutationId)
        ? messages
        : [...messages, { senderType: "seller", text, createdAt, clientMutationId }]);
      setReplyText("");
      setNotice({ type: "ok", text: "Reply saved securely. It will send automatically when you’re back online." });
    };

    try {
      if (!navigator.onLine) {
        await queueReply();
        return;
      }
      const response = await fetch(
        `${getApiBaseUrl()}/api/sellers/conversations/${encodeURIComponent(selectedConversationId)}/reply`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ text, clientMutationId }),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.error || "Could not send your reply."
        );
      }

      setConversationMessages((messages) => messages.some((message) => message.clientMutationId === clientMutationId)
        ? messages.map((message) => message.clientMutationId === clientMutationId ? data.message : message)
        : [...messages, data.message]);

      setReplyText("");

      setNotice({
        type: "ok",
        text: "Reply sent to the buyer.",
      });
    } catch (cause) {
      if (!navigator.onLine || cause instanceof TypeError) {
        try {
          await queueReply();
          return;
        } catch {
          setNotice({ type: "err", text: "Could not securely save the reply offline. Reconnect and try again." });
          return;
        }
      }
      setNotice({
        type: "err",
        text:
          cause instanceof Error
            ? cause.message
            : "Could not send your reply.",
      });
    } finally {
      setSendingReply(false);
    }
  }

  const activeListings = listings.filter(
    (i) =>
      i.status === "active" ||
      i.status === "approved" ||
      i.isActive
  );

  const soldListings = listings.filter(
    (i) => i.status === "sold"
  );

  const pendingListings = listings.filter(
    (i) =>
      i.status === "pending" ||
      i.status === "pending_review"
  );

  const animatedRevenue = useCountUp(
    loading
      ? 0
      : soldListings.reduce(
          (sum, i) => sum + Number(i.price || 0),
          0
        )
  );

  const name =
    seller?.businessName ||
    seller?.fullName ||
    "Your shop";

  const firstName =
    seller?.fullName?.split(" ")[0] || "Seller";

  const visibleNav = NAV.filter(({ key }) => key !== "Messages" || seller?.messagingConsent !== "disabled");

  const list = (items: Listing[]) =>
    items.length ? (
      <div className="columns-2 gap-3 md:columns-3 xl:columns-4 2xl:columns-5">
        {items.map((l, i) => (
          <ListingCard
            key={l._id || l.id}
            listing={l}
            index={i}
          />
        ))}
      </div>
    ) : (
      <div className="py-8 text-center">
        <p className="mb-4 mt-0 text-[14px] text-[#6B6480]">
          No items yet. Add your first one to start selling.
        </p>

        <Link href="/seller/create-listing" className={solid}>
          Add item
        </Link>
      </div>
    );

  const groups: Record<string, Listing[]> = {
    All: listings,
    Active: activeListings,
    Pending: pendingListings,
    Sold: soldListings,
  };

  const shown = groups[filter].filter((l) =>
    `${l.title || l.name} ${l.category}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  const sales = buildSales(soldListings, range);

  const upload = (
    kind: "avatar" | "cover",
    text: string,
    cls: string
  ) => (
    <label
      className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-xl px-4 text-[14px] font-bold ${cls}`}
    >
      {uploading === kind ? "Uploading…" : text}

      <input
        type="file"
        accept="image/*"
        className="sr-only"
        disabled={uploading !== null}
        onChange={(e) => {
          void uploadImage(kind, e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );

  return (
    <main className="kd fixed inset-0 flex flex-col overflow-hidden bg-[#EDEDED] text-[#1E1033] antialiased lg:pl-60">
      <style>{CSS}</style>

      <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col overflow-x-clip bg-white pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        <header className="z-30 shrink-0 border-b border-[#EEEBF6] bg-gradient-to-bl from-[#D9F3F5] to-white to-60% px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)] lg:px-8 lg:pt-6">
          <div className="flex items-center gap-2 min-[360px]:gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2 lg:invisible">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="Koombo logo"
                className="h-11 w-11 shrink-0 object-contain"
              />

              <div className="min-w-0">
                <p className="m-0 truncate text-[22px] font-extrabold leading-none tracking-tight">
                  Koombo
                </p>

                <p className="m-0 mt-1 text-[13px] text-[#6B6480]">
                  Seller
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setNotificationPanelOpen((open) => !open)}
              aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ""}`}
              aria-expanded={notificationPanelOpen}
              className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full border-0 bg-transparent"
            >
              <Icon name="Bell" className="h-6 w-6" />
              {unreadNotifications > 0 && (
                <span className="absolute right-0 top-0 grid min-h-5 min-w-5 place-items-center rounded-full bg-[#C4264A] px-1 text-[10px] font-bold text-white">
                  {unreadNotifications > 9 ? "9+" : unreadNotifications}
                </span>
              )}
            </button>

            {seller?.messagingConsent !== "disabled" && (
              <button
                type="button"
                onClick={openMessages}
                aria-label="View buyer messages"
                className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full border-0 bg-transparent"
              >
                <Icon name="Messages" className="h-6 w-6" />

                {unreadMessages > 0 && (
                  <span className="absolute right-0 top-0 grid min-h-5 min-w-5 place-items-center rounded-full bg-[#C4264A] px-1 text-[10px] font-bold text-white">
                    {unreadMessages > 9 ? "9+" : unreadMessages}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setTab("Profile")}
              aria-label="Open profile"
              className="shrink-0 rounded-full border-0 bg-transparent p-0 [&>*]:rounded-full"
            >
              <Avatar
                src={seller?.avatarUrl}
                label={name}
                size="h-12 w-12"
              />
            </button>
          </div>

          <div className="mt-2 lg:-mt-10 lg:mr-32">
            <h1 className="m-0 break-words text-[clamp(20px,6vw,28px)] font-bold leading-tight">
              {tab === "Home" ? (
                <>
                  {greeting}, {firstName}!{" "}
                  <span aria-hidden="true">👋</span>
                </>
              ) : tab === "Listings" ? (
                "Products"
              ) : (
                tab
              )}
            </h1>

            {tab === "Home" && (
              <p className="m-0 text-[13px] font-semibold text-[#6B6480]">
                Grow your business with Koombo
              </p>
            )}
          </div>
        </header>

        {notificationPanelOpen && (
          <section className="fixed right-3 top-[calc(env(safe-area-inset-top)+68px)] z-50 flex max-h-[78vh] w-[min(94vw,420px)] flex-col overflow-hidden rounded-2xl border border-[#EEEBF6] bg-white shadow-[0_16px_50px_rgba(30,16,51,.24)] lg:right-[calc((100vw-80rem)/2+2rem)]" role="dialog" aria-label="Notification centre">
            <div className="flex items-center justify-between gap-3 border-b border-[#EEEBF6] p-4">
              <div>
                <h2 className="m-0 text-[16px] font-bold">Notifications</h2>
                <p className="m-0 mt-1 text-[12px] text-[#6B6480]">Shop updates, saved to your account</p>
              </div>
              <div className="flex items-center gap-2">
                {unreadNotifications > 0 && <button type="button" onClick={() => void markAllNotificationsRead()} className="min-h-9 rounded-lg border-0 bg-transparent px-2 text-[12px] font-bold text-[#5420A8]">Mark all read</button>}
                <button type="button" onClick={() => setNotificationPanelOpen(false)} aria-label="Close notifications" className="grid h-9 w-9 place-items-center rounded-full border-0 bg-[#F5F2F9] text-lg">×</button>
              </div>
            </div>
            {notificationError && <p role="status" className="m-0 border-b border-[#EEEBF6] px-4 py-3 text-[12px] text-[#6B6480]">{notificationError}</p>}
            <div className="min-h-0 flex-1 divide-y divide-[#F1EEF5] overflow-y-auto">
              {notifications.length ? notifications.map((notification) => (
                <button
                  key={notification._id}
                  type="button"
                  onClick={() => {
                    void markNotificationRead(notification);
                    setNotificationPanelOpen(false);
                    const target = notification.url && notification.url.startsWith("/") && !notification.url.startsWith("//") ? notification.url : `/seller/dashboard/${encodeURIComponent(sellerId)}`;
                    router.push(target);
                  }}
                  className={`flex w-full items-start gap-3 border-0 p-4 text-left ${notification.readAt ? "bg-white" : "bg-[#F8F5FF]"}`}
                >
                  <span className="relative mt-0.5 h-10 w-10 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/pwa-192.png" alt="" className="h-10 w-10 rounded-full border border-[#EEEBF6] object-cover" />
                    {!notification.readAt && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#6B2FD0]" aria-label="Unread" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block text-[13px] leading-5 text-[#1E1033]">{notification.title}</strong>
                    <span className="mt-1 block text-[12px] leading-5 text-[#6B6480]">{notification.body}</span>
                    <time className="mt-2 block text-[11px] text-[#8B8498]" dateTime={notification.createdAt}>{new Date(notification.createdAt).toLocaleString()}</time>
                  </span>
                </button>
              )) : (
                <p className="m-0 px-5 py-10 text-center text-[13px] text-[#6B6480]">You’re all caught up. Important shop updates will appear here.</p>
              )}
            </div>
          </section>
        )}

        <div
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-6"
        >
          {tab === "Listings" && (
            <div className="sticky top-0 z-30 bg-white/90 px-4 py-2 backdrop-blur-md lg:px-8">
              <label className="flex max-w-2xl items-center gap-3 rounded-full border border-[#E4E4E4] bg-white px-5 shadow-[0_6px_20px_rgba(0,0,0,.1)]">
                <Icon name="Search" />

                <input
                  type="search"
                  aria-label="Search your items"
                  placeholder="Search your items"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="min-w-0 flex-1 border-0 bg-transparent py-3.5 text-[16px] outline-none"
                />
              </label>
            </div>
          )}

          <div
            key={tab}
            className="rise space-y-4 px-3 pt-2 min-[360px]:px-4 lg:px-8"
          >
            {loading ? (
              <div aria-label="Loading" className="space-y-4">
                <div className="shine h-64 rounded-3xl" />
                <div className="shine h-40 rounded-2xl" />
              </div>
            ) : error ? (
              <div role="alert" className={`${box} p-5`}>
                <strong>Your dashboard didn’t load</strong>

                <p className="text-[14px] text-[#C4264A]">
                  {error}
                </p>
                {online ? (
                  <Link href="/seller/signin" className={solid}>Sign in again</Link>
                ) : (
                  <p className="mb-0 text-[13px] text-[#6B6480]">Connect to the internet once to load this dashboard for offline use.</p>
                )}
              </div>
            ) : (
              <>
                {offlineSnapshot && (
                  <p role="status" className="m-0 rounded-xl bg-[#F5F1FA] px-3 py-2 text-[12px] font-semibold text-[#5420A8]">
                    Offline · showing your saved dashboard{!online ? "" : " while updates sync"}
                  </p>
                )}
                {notice && (
                  <p
                    role="status"
                    className={`m-0 rounded-xl p-3 text-[14px] font-bold ${
                      notice.type === "ok"
                        ? "bg-[#D5F1F3] text-[#08666E]"
                        : "bg-[#FDE3E8] text-[#A91D3D]"
                    }`}
                  >
                    {notice.text}
                  </p>
                )}

                {messageAlert && seller?.messagingConsent !== "disabled" && (
                  <button
                    type="button"
                    onClick={openMessages}
                    className="w-full rounded-xl border-0 bg-[#E4F6F7] p-3 text-left text-[14px] font-bold text-[#08666E]"
                  >
                    {messageAlert}{" "}
                    <span className="underline">
                      Open inbox
                    </span>
                  </button>
                )}

                {tab === "Home" && <SellerPwaSettings promptOnly />}

                {/* HOME */}
                {tab === "Home" && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-start [&>*]:min-w-0">
                    <section className="rounded-3xl bg-gradient-to-br from-[#6B2FD0] to-[#2A0F5C] p-4 text-white shadow-[0_14px_30px_rgba(84,32,168,.3)]">
                      <div className="flex items-center gap-3">
                        <Icon
                          name="Store"
                          className="h-10 w-10 shrink-0"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="m-0 text-[13px] text-white/75">
                            Your store
                          </p>

                          <h2 className="m-0 break-words text-[20px] font-extrabold leading-tight">
                            {name}
                          </h2>

                          {seller?.status && (
                            <div className="mt-2">
                              <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${seller.status === 'active' ? 'bg-emerald-100 text-emerald-800' : seller.status === 'rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-900'}`}>
                                {seller.status === 'active' ? 'Verified seller' : seller.status === 'rejected' ? 'Verification needs attention' : 'Verification pending'}
                              </span>
                              {seller.status === 'rejected' && seller.verificationReason && <p className="mb-0 mt-2 text-[12px] leading-5 text-white/90">{seller.verificationReason}</p>}
                            </div>
                          )}
                        </div>
                      </div>

                      <dl className="m-0 mt-5 grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)] divide-x divide-white/25">
                        {[
                          ["Total sales", money(animatedRevenue)],
                          ["Sold items", soldListings.length],
                          ["Active", activeListings.length],
                        ].map(([label, value]) => (
                          <div
                            key={label}
                            className="flex min-w-0 flex-col-reverse px-2.5 first:pl-0"
                          >
                            <dt className="text-[12px] text-white/75">
                              {label}
                            </dt>

                            <dd className="m-0 break-words text-[clamp(13px,4.2vw,18px)] font-extrabold">
                              {value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </section>

                    {/* SALES INSIGHTS */}
                    <section className={`${box} p-4`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="m-0 flex items-center gap-2 text-[16px] font-bold">
                          <Icon name="Insights" />
                          Sales performance
                        </h2>

                        <div className="flex rounded-full bg-[#F2F0F7] p-1">
                          {[7, 30, 90].map((d) => (
                            <button
                              key={d}
                              type="button"
                              aria-pressed={range === d}
                              onClick={() => setRange(d)}
                              className={`min-h-[36px] rounded-full border-0 px-3 text-[13px] font-bold ${
                                range === d
                                  ? "bg-[#5420A8] text-white"
                                  : "bg-transparent text-[#6B6480]"
                              }`}
                            >
                              {d}D
                            </button>
                          ))}
                        </div>
                      </div>

                      <p className="m-0 mt-2 break-words text-[clamp(22px,7vw,28px)] font-extrabold tracking-tight">
                        {money(sales.total)}
                      </p>

                      <p className="m-0 text-[13px] text-[#6B6480]">
                        {sales.change === null ? (
                          `Last ${range} days`
                        ) : (
                          <>
                            <b
                              className={
                                sales.change < 0
                                  ? "text-[#C4264A]"
                                  : "text-[#0B8A5C]"
                              }
                            >
                              {sales.change > 0 ? "+" : ""}
                              {sales.change}%
                            </b>{" "}
                            from the previous {range} days
                          </>
                        )}
                      </p>

                      <svg
                        key={range}
                        viewBox="0 0 320 96"
                        className="rise mt-2 w-full"
                        role="img"
                        aria-label={`Sales over the last ${range} days`}
                      >
                        <path
                          d={`${sales.line} L313 96 L7 96Z`}
                          fill="#5420A8"
                          fillOpacity=".12"
                        />

                        <path
                          d={sales.line}
                          fill="none"
                          stroke="#5420A8"
                          strokeWidth="3"
                        />

                        {sales.points.map(([x, y], i) => (
                          <circle
                            key={i}
                            cx={x}
                            cy={y}
                            r="4.5"
                            fill="#5420A8"
                          />
                        ))}
                      </svg>

                      <div className="flex justify-between gap-1 text-center text-[10px] text-[#6B6480] min-[400px]:text-[11px]">
                        {sales.labels.map((l, i) => (
                          <span key={i}>{l}</span>
                        ))}
                      </div>
                    </section>

                    {/* QUICK ACTIONS */}
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        {
                          label: "Add product",
                          icon: "Plus",
                          color: "bg-[#5420A8]",
                          run: () =>
                            router.push("/seller/create-listing"),
                        },
                        {
                          label: "Manage orders",
                          icon: "Orders",
                          color: "bg-[#0E8C96]",
                          run: () => setTab("Orders"),
                        },
                      ].map((a) => (
                        <button
                          key={a.label}
                          type="button"
                          onClick={a.run}
                          className={`${box} flex min-w-0 flex-col items-center gap-2 border-0 px-2 py-3 text-[13px] font-bold leading-tight`}
                        >
                          <span
                            className={`grid h-11 w-11 place-items-center rounded-2xl text-white ${a.color}`}
                          >
                            <Icon
                              name={a.icon}
                              className="h-6 w-6"
                            />
                          </span>

                          {a.label}
                        </button>
                      ))}
                    </div>

                    {/* RECENT SALES */}
                    <section className={`${box} p-4`}>
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="m-0 flex items-center gap-2 text-[17px] font-bold">
                          <Icon name="Orders" />
                          Recent sales
                        </h2>

                        <button
                          type="button"
                          onClick={() => setTab("Orders")}
                          className="min-h-[44px] shrink-0 border-0 bg-transparent text-[14px] font-bold text-[#5420A8]"
                        >
                          See all
                        </button>
                      </div>

                      {soldListings.length === 0 && (
                        <p className="text-center text-[14px] text-[#6B6480]">
                          No sales yet. Sold items will show here.
                        </p>
                      )}

                      {soldListings
                        .slice()
                        .sort(
                          (a, b) => soldTime(b) - soldTime(a)
                        )
                        .slice(0, 3)
                        .map((l) => {
                          const first = l.images?.[0];

                          const photo =
                            (typeof first === "string"
                              ? first
                              : first?.url) ||
                            l.imageUrl ||
                            l.image;

                          const title =
                            l.title ||
                            l.name ||
                            "Untitled listing";

                          return (
                            <div
                              key={l._id || l.id}
                              className="flex items-center gap-2 py-2 min-[360px]:gap-3"
                            >
                              {photo ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={photo}
                                  alt=""
                                  className="h-12 w-12 shrink-0 rounded-xl object-cover"
                                />
                              ) : (
                                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#EFE8FB] font-extrabold text-[#5420A8]">
                                  {title[0]}
                                </span>
                              )}

                              <div className="min-w-0 flex-1">
                                <strong className="block truncate text-[14px]">
                                  {title}
                                </strong>

                                <span className="block truncate text-[12px] text-[#6B6480]">
                                  {l.category || "Other"}
                                </span>
                              </div>

                              <b className="shrink-0 text-[13px]">
                                {money(Number(l.price || 0))}
                              </b>

                              <span className="hidden shrink-0 rounded-lg bg-[#D5F4E6] px-2 py-1 text-[11px] font-bold text-[#08734C] min-[360px]:inline">
                                Sold
                              </span>
                            </div>
                          );
                        })}
                    </section>
                  </div>
                )}

                {/* MESSAGES */}
                {tab === "Messages" && (
                  <section className={`${box} overflow-hidden`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEBF6] p-4">
                      <div>
                        <h2 className="m-0 text-[17px] font-bold">
                          Buyer messages
                        </h2>

                        <p className="m-0 mt-1 text-[12px] text-[#6B6480]">
                          Refreshes automatically while this dashboard is open.
                        </p>
                      </div>

                      <p className="m-0 text-[12px] leading-5 text-[#6B6480]">
                        Enable push notifications in your app settings to receive alerts when Koombo is closed.
                      </p>
                    </div>

                    {conversations.length === 0 ? (
                      <p className="m-0 p-8 text-center text-[14px] text-[#6B6480]">
                        Buyer conversations will appear here as soon as someone messages one of your listings.
                      </p>
                    ) : (
                      <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(220px,0.8fr)_minmax(0,1.4fr)]">
                        <div className="max-h-[35vh] min-w-0 overflow-y-auto border-b border-[#EEEBF6] md:max-h-[65vh] md:border-b-0 md:border-r">
                          {conversations.map((item) => {
                            const id = item.conversation._id;

                            const active =
                              selectedConversationId === id;

                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => {
                                  setSelectedConversationId(id);
                                  setUnreadMessages(0);
                                }}
                                className={`block w-full border-0 border-b border-[#EEEBF6] p-4 text-left ${
                                  active
                                    ? "bg-[#F3EFFF]"
                                    : "bg-white"
                                }`}
                              >
                                <strong className="block truncate text-[14px]">
                                  {item.listingTitle || "Your listing"}
                                </strong>

                                <span className="mt-1 block truncate text-[13px] text-[#6B6480]">
                                  {item.lastMessage?.text ||
                                    "Buyer sent an attachment"}
                                </span>

                                <span className="mt-1 block text-[11px] text-[#8B8498]">
                                  {item.lastMessage?.createdAt
                                    ? new Date(
                                        item.lastMessage.createdAt
                                      ).toLocaleString()
                                    : ""}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex min-h-[360px] min-w-0 flex-col">
                          {selectedConversationId ? (
                            <>
                              <div className="max-h-[48vh] flex-1 space-y-3 overflow-y-auto p-4">
                                {conversationMessages.map(
                                  (message, index) => (
                                    <div
                                      key={`${message.createdAt || "message"}-${index}`}
                                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[14px] ${
                                        message.senderType === "seller"
                                          ? "ml-auto bg-[#5420A8] text-white"
                                          : "bg-[#F2F0F7] text-[#1E1033]"
                                      }`}
                                    >
                                      <p className="m-0 whitespace-pre-wrap break-words">
                                        {message.text || "Attachment"}
                                      </p>

                                      {message.attachments?.map(
                                        (attachment) => (
                                          <a
                                            key={attachment}
                                            href={attachment}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="mt-1 block underline"
                                          >
                                            View attachment
                                          </a>
                                        )
                                      )}

                                      <time className="mt-1 block text-[10px] opacity-70">
                                        {message.createdAt
                                          ? new Date(
                                              message.createdAt
                                            ).toLocaleString()
                                          : ""}
                                      </time>
                                    </div>
                                  )
                                )}

                                {conversationMessages.length === 0 && (
                                  <p className="text-center text-[13px] text-[#6B6480]">
                                    Loading conversation…
                                  </p>
                                )}
                              </div>

                              <form
                                className="flex gap-2 border-t border-[#EEEBF6] p-3"
                                onSubmit={(event) => {
                                  event.preventDefault();
                                  void sendSellerReply();
                                }}
                              >
                                <input
                                  aria-label="Write a reply"
                                  value={replyText}
                                  onChange={(event) =>
                                    setReplyText(event.target.value)
                                  }
                                  placeholder="Write a reply…"
                                  className={`${field} min-w-0 flex-1`}
                                />

                                <button
                                  type="submit"
                                  disabled={
                                    sendingReply ||
                                    !replyText.trim()
                                  }
                                  className={`${solid} shrink-0 px-4`}
                                >
                                  {sendingReply
                                    ? "Sending…"
                                    : "Send"}
                                </button>
                              </form>
                            </>
                          ) : (
                            <p className="m-auto p-6 text-center text-[14px] text-[#6B6480]">
                              Choose a conversation to read and reply.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {/* PRODUCTS */}
                {tab === "Listings" && (
                  <section>
                    <div className="mb-4 flex gap-2 overflow-x-auto py-1">
                      {Object.keys(groups).map((g) => (
                        <button
                          key={g}
                          type="button"
                          aria-pressed={filter === g}
                          onClick={() => setFilter(g)}
                          className={`min-h-[44px] shrink-0 rounded-full border-0 px-5 text-[14px] font-bold ${
                            filter === g
                              ? "bg-[#222] text-white"
                              : "bg-[#F2F2F2] text-[#222]"
                          }`}
                        >
                          {g} {groups[g].length}
                        </button>
                      ))}
                    </div>

                    <div key={filter}>
                      {shown.length || !listings.length ? (
                        list(shown)
                      ) : (
                        <p className="py-10 text-center text-[14px] text-[#717171]">
                          No matching items. Try another word or filter.
                        </p>
                      )}
                    </div>
                  </section>
                )}

                {/* ORDERS */}
                {tab === "Orders" && (
                  <section className={`${box} px-4 py-2`}>
                    <h2 className="text-[17px] font-bold">
                      Sold items
                    </h2>

                    {soldListings.length ? (
                      list(soldListings)
                    ) : (
                      <p className="py-6 text-center text-[14px] text-[#6B6480]">
                        No sales yet. Sold items will show here.
                      </p>
                    )}
                  </section>
                )}

                {/* PROFILE */}
                {tab === "Profile" && (
                  <div className="mx-auto max-w-xl space-y-4">
                    <section className={`${box} overflow-hidden`}>
                      <div className="relative h-32 bg-gradient-to-br from-[#5420A8] to-[#0E8C96]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {seller?.coverUrl && (
                          <img
                            src={seller.coverUrl}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>

                      <div className="p-4">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={seller?.avatarUrl}
                            label={name}
                            size="h-16 w-16"
                          />

                          <div className="min-w-0">
                            <strong className="block truncate text-[18px]">
                              {name}
                            </strong>

                            <span className="block truncate text-[14px] text-[#6B6480]">
                              {seller?.fullName}
                            </span>
                          </div>
                        </div>

                        {seller?.bio && (
                          <p className="mb-0 break-words text-[14px] leading-relaxed">
                            {seller.bio}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap gap-2">
                          {upload(
                            "avatar",
                            "Change photo",
                            "bg-[#EEEBF6] text-[#5420A8]"
                          )}

                          {upload(
                            "cover",
                            "Change cover",
                            "bg-[#EEEBF6] text-[#5420A8]"
                          )}
                        </div>
                      </div>
                    </section>

                    <section className={`${box} space-y-3 p-4`} aria-labelledby="messaging-consent-title">
                      <div>
                        <h2 id="messaging-consent-title" className="m-0 text-[16px] font-bold">Buyer messages</h2>
                        <p className="mb-0 mt-1 text-[13px] leading-5 text-[#6B6480]">
                          {seller?.messagingConsent === "requested"
                            ? "May buyers contact your shop in the Koombo inbox? Choose whether to receive buyer messages."
                            : seller?.messagingConsent === "disabled"
                              ? "Buyer messages are currently turned off for your shop."
                              : "Buyers can contact your shop through the Koombo inbox."}
                        </p>
                      </div>
                      {seller?.messagingConsent === "requested" ? (
                        <div className="grid grid-cols-2 gap-2">
                          <button type="button" disabled={messagingSaving} onClick={() => void updateMessagingConsent("enabled")} className="min-h-11 rounded-xl border-0 bg-[#5420A8] px-3 text-[13px] font-bold text-white disabled:opacity-60">{messagingSaving ? "Saving…" : "Allow messages"}</button>
                          <button type="button" disabled={messagingSaving} onClick={() => void updateMessagingConsent("disabled")} className="min-h-11 rounded-xl border border-[#EAE8F0] bg-white px-3 text-[13px] font-bold text-[#514565] disabled:opacity-60">Not now</button>
                        </div>
                      ) : seller?.messagingConsent === "disabled" ? (
                        <button type="button" disabled={messagingSaving} onClick={() => void updateMessagingConsent("enabled")} className={`${solid} w-full`}>{messagingSaving ? "Saving…" : "Enable buyer messages"}</button>
                      ) : (
                        <button type="button" disabled={messagingSaving} onClick={() => void updateMessagingConsent("disabled")} className="min-h-10 rounded-xl border border-[#D8D0E6] bg-white px-3 text-[12px] font-bold text-[#5420A8] disabled:opacity-60">{messagingSaving ? "Saving…" : "Turn off buyer messages"}</button>
                      )}
                    </section>

                    <SellerPwaSettings />

                    <section className={`${box} space-y-3 p-4`} aria-labelledby="seller-verification-title">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h2 id="seller-verification-title" className="m-0 text-[16px] font-bold">Seller verification</h2>
                          <p className="mb-0 mt-1 text-[13px] leading-5 text-[#6B6480]">
                            {seller?.status === 'active' ? 'Your seller account is verified.' : seller?.status === 'rejected' ? 'Review the note below and submit updated supporting documents.' : 'Your application is waiting for the Koombo team to review it.'}
                          </p>
                        </div>
                        <span className={`rounded-full px-3 py-1.5 text-[12px] font-bold capitalize ${seller?.status === 'active' ? 'bg-emerald-50 text-emerald-700' : seller?.status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'}`}>
                          {seller?.status === 'active' ? 'Approved' : seller?.status === 'rejected' ? 'Needs attention' : 'Pending'}
                        </span>
                      </div>
                      {seller?.status === 'rejected' && seller.verificationReason && <p className="m-0 rounded-xl bg-rose-50 p-3 text-[13px] leading-5 text-rose-800"><strong>Admin note:</strong> {seller.verificationReason}</p>}
                      {verificationDocuments.length > 0 && (
                        <ul className="m-0 space-y-2 p-0">
                          {verificationDocuments.map((document) => <li key={document.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#F7F5FA] px-3 py-2 text-[12px]"><span className="min-w-0 truncate font-semibold text-[#352A45]">{document.name}</span><span className="shrink-0 text-[#8B8498]">{new Date(document.uploadedAt).toLocaleDateString()}</span></li>)}
                        </ul>
                      )}
                      {seller?.status !== 'active' && (
                        <label className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-[#5420A8] px-4 text-[13px] font-bold text-white ${verificationUploading ? 'pointer-events-none opacity-60' : ''}`}>
                          {verificationUploading ? 'Uploading document…' : 'Upload verification document'}
                          <input type="file" accept="application/pdf,image/jpeg,image/png" disabled={verificationUploading || verificationDocuments.length >= 10} className="sr-only" onChange={(event) => { void uploadVerificationDocument(event.target.files?.[0]); event.target.value = ''; }} />
                        </label>
                      )}
                      {verificationDocuments.length >= 10 && <p className="m-0 text-[12px] text-[#8B8498]">You have reached the 10-document limit.</p>}
                      <p className="m-0 text-[11px] leading-4 text-[#8B8498]">PDF, JPG or PNG · up to 5 MB each. Documents are stored privately and visible only to you and authorized administrators.</p>
                      {verificationUploadError && <p role="alert" className="m-0 rounded-xl bg-rose-50 p-3 text-[12px] font-semibold text-rose-700">{verificationUploadError}</p>}
                    </section>

                    {/* EDIT PROFILE */}
                    {editing ? (
                      <section
                        className={`${box} space-y-3 p-4`}
                      >
                        {(
                          [
                            ["fullName", "Your name"],
                            ["businessName", "Shop name"],
                            ["phone", "Phone number"],
                            ["location", "Location"],
                          ] as const
                        ).map(([key, label]) => (
                          <label
                            key={key}
                            className="block text-[14px] font-bold"
                          >
                            {label}

                            <input
                              type={
                                key === "phone" ? "tel" : "text"
                              }
                              value={form[key]}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  [key]: e.target.value,
                                })
                              }
                              className={`${field} mt-1`}
                            />
                          </label>
                        ))}

                        <label className="block text-[14px] font-bold">
                          About your shop

                          <textarea
                            rows={3}
                            maxLength={240}
                            value={form.bio}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                bio: e.target.value,
                              })
                            }
                            className={`${field} mt-1`}
                          />
                        </label>

                        <div className="flex flex-wrap gap-2">
                          {formCategories.map((c) => (
                            <button
                              key={c}
                              type="button"
                              aria-label={`Remove ${c}`}
                              onClick={() =>
                                setFormCategories(
                                  formCategories.filter(
                                    (x) => x !== c
                                  )
                                )
                              }
                              className="min-h-[40px] rounded-full border-0 bg-[#FFF0C2] px-4 text-[14px] font-bold"
                            >
                              {c} ×
                            </button>
                          ))}
                        </div>

                        <div className="flex gap-2">
                          <input
                            aria-label="New category"
                            placeholder="Add a category"
                            value={newCategory}
                            onChange={(e) =>
                              setNewCategory(e.target.value)
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                addCategory();
                              }
                            }}
                            className={`${field} min-w-0 flex-1`}
                          />

                          <button
                            type="button"
                            onClick={addCategory}
                            className={`${solid} shrink-0`}
                          >
                            Add
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => setEditing(false)}
                            className={`${box} min-h-[48px] border-0 text-[15px] font-bold`}
                          >
                            Cancel
                          </button>

                          <button
                            type="button"
                            disabled={saving}
                            onClick={saveProfile}
                            className={solid}
                          >
                            {saving
                              ? "Saving…"
                              : "Save changes"}
                          </button>
                        </div>
                      </section>
                    ) : (
                      <>
                        {/* PROFILE INFORMATION */}
                        <dl className={`${box} m-0 px-4`}>
                          {[
                            ["Email", seller?.email],
                            ["Phone", seller?.phone],
                            ["Location", seller?.location],
                            ["Status", seller?.status],
                            [
                              "Categories",
                              seller?.categories?.join(", "),
                            ],
                          ].map(([label, value]) => (
                            <div
                              key={label}
                              className="border-b border-[#EEEBF6] py-3 last:border-0"
                            >
                              <dt className="text-[13px] text-[#6B6480]">
                                {label}
                              </dt>

                              <dd className="m-0 break-words text-[15px] font-bold">
                                {value || "Not set"}
                              </dd>
                            </div>
                          ))}
                        </dl>

                        <button
                          type="button"
                          onClick={startEditing}
                          className={`${solid} w-full`}
                        >
                          Edit profile
                        </button>

                        <button
                          type="button"
                          onClick={signOut}
                          className="min-h-[48px] w-full rounded-xl border-0 bg-[#FDE3E8] text-[15px] font-bold text-[#A91D3D]"
                        >
                          Sign out
                        </button>
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* NAVIGATION */}
      <nav
        aria-label="Seller navigation"
        className="z-40 shrink-0 bg-white px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2 lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-60 lg:flex-col lg:gap-2 lg:overflow-y-auto lg:border-r lg:border-[#EEEBF6] lg:px-4 lg:py-6"
      >
        <div className="hidden items-center gap-3 px-2 pb-6 lg:flex">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Koombo logo"
            className="h-11 w-11 shrink-0 object-contain"
          />

          <div>
            <p className="m-0 text-[22px] font-extrabold leading-none tracking-tight">
              Koombo
            </p>

            <p className="m-0 mt-1 text-[13px] text-[#6B6480]">
              Seller
            </p>
          </div>
        </div>

        <div className={`mx-auto grid max-w-md ${visibleNav.length === 5 ? "grid-cols-6" : "grid-cols-5"} items-center rounded-[28px] bg-[#1E1033] px-2 shadow-[0_10px_28px_rgba(30,16,51,.35)] lg:contents`}>
          {visibleNav.map(
            ({ key, label, icon }, index) => {
              const active = tab === key;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  aria-current={
                    active ? "page" : undefined
                  }
                  style={{
                    order: index < 2 ? index : index + 1,
                  }}
                  className={`flex h-[66px] min-w-0 flex-col items-center justify-center gap-1 border-0 bg-transparent p-0 text-[11px] font-bold lg:h-12 lg:shrink-0 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-2xl lg:px-4 lg:text-[15px] ${
                    active
                      ? "text-white lg:bg-[#EFE8FB] lg:text-[#5420A8]"
                      : "text-[#B9AFD0] lg:text-[#6B6480] lg:hover:bg-[#F6F2FD]"
                  }`}
                >
                  <span
                    className={`grid h-8 w-12 place-items-center rounded-full transition-colors duration-300 lg:h-6 lg:w-6 lg:bg-transparent lg:text-inherit ${
                      active
                        ? "bg-white text-[#5420A8]"
                        : ""
                    }`}
                  >
                    <Icon
                      name={icon}
                      active={active}
                      className="h-[22px] w-[22px]"
                    />
                  </span>

                  {label}
                </button>
              );
            }
          )}


          <Link
            href="/seller/create-listing"
            aria-label="Add product"
            style={{ order: 2 }}
            className="mx-auto -mt-7 grid h-14 w-14 place-items-center rounded-full border-4 border-solid border-white bg-[#0E8C96] text-white shadow-lg lg:hidden"
          >
            <Icon name="Plus" className="h-7 w-7" />
          </Link>
        </div>
      </nav>
    </main>
  );
}
