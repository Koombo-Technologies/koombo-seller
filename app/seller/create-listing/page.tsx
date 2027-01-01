"use client";

import {
  FormEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { getApiBaseUrl } from "../../../lib/auth-config";

type Seller = {
  id?: string;
  _id?: string;
  fullName?: string;
  businessName?: string;
  email?: string;
  phone?: string;
  location?: string;
};

type ProductForm = {
  title: string;
  description: string;
  category: string;
  subcategory: string;
  condition: string;
  price: string;
  discountPercent: string;
  stock: string;
  productDetails: Record<string, string>;
};

const PRODUCT_DETAIL_LABELS: Record<string, string> = {
  productType: "Product type",
  brand: "Brand",
  model: "Model",
  color: "Color",
  size: "Size",
  material: "Material",
  storage: "Storage",
  ram: "RAM",
  author: "Author",
  isbn: "ISBN",
  ingredients: "Ingredients",
  weight: "Weight",
  expiryDate: "Expiry date",
};

const CATEGORIES = [
  "Fashion",
  "Electronics",
  "Phones & Accessories",
  "Food",
  "Books",
  "Beauty",
  "Home & Furniture",
  "Services",
  "Sports",
  "Other",
];

const CONDITIONS = [
  "New",
  "Used - like new",
  "Used - good",
  "Used - fair",
];

const INITIAL_FORM: ProductForm = {
  title: "",
  description: "",
  category: "Other",
  subcategory: "",
  condition: "New",
  price: "",
  discountPercent: "",
  stock: "1",
  productDetails: {},
};

// Animated AI sparkles. Motion stops for users who prefer reduced motion.
function AiSparkles({ className = "h-6 w-6" }: { className?: string }) {
  const star = "M12 2c.9 5.4 4.6 9.1 10 10-5.4.9-9.1 4.6-10 10-.9-5.4-4.6-9.1-10-10 5.4-.9 9.1-4.6 10-10z";

  return (
    <span className={`relative inline-block shrink-0 ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="absolute bottom-0 left-0 h-[75%] w-[75%] animate-[spin_6s_linear_infinite] motion-reduce:animate-none"
      >
        <path d={star} />
      </svg>
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="absolute right-0 top-0 h-[45%] w-[45%] animate-pulse motion-reduce:animate-none"
      >
        <path d={star} />
      </svg>
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="absolute bottom-0 right-0 h-[30%] w-[30%] animate-pulse [animation-delay:700ms] motion-reduce:animate-none"
      >
        <path d={star} />
      </svg>
    </span>
  );
}

type PayoutMethod = "mtn_momo" | "telecel_cash" | "at_money" | "bank";

type PaymentDetails = {
  payoutMethod: PayoutMethod | "";
  accountName: string;
  mobileMoneyNumber: string;
  bankName: string;
  bankAccountNumber: string;
};

type PaymentErrors = Partial<Record<keyof PaymentDetails, string>>;

const EMPTY_PAYMENT: PaymentDetails = {
  payoutMethod: "",
  accountName: "",
  mobileMoneyNumber: "",
  bankName: "",
  bankAccountNumber: "",
};

const METHODS: { id: PayoutMethod; label: string; badge: string; style: string }[] = [
  { id: "mtn_momo", label: "MTN Mobile Money", badge: "MTN", style: "bg-[#FFCC00] text-black" },
  { id: "telecel_cash", label: "Telecel Cash", badge: "T", style: "bg-[#E30613] text-white" },
  { id: "at_money", label: "AT Money", badge: "AT", style: "bg-[#0B3D91] text-white" },
  { id: "bank", label: "Bank Account", badge: "🏦", style: "bg-[#EEE7F8] text-[#5420A8]" },
];

// Keeps only the fields that belong to the chosen method.
function normalizePayment(d: PaymentDetails): PaymentDetails {
  const isBank = d.payoutMethod === "bank";
  const phone = d.mobileMoneyNumber.replace(/[\s-]/g, "").replace(/^(\+?233)/, "0");
  return {
    payoutMethod: d.payoutMethod,
    accountName: isBank ? d.accountName.trim() : "",
    mobileMoneyNumber: isBank ? "" : phone,
    bankName: isBank ? d.bankName.trim() : "",
    bankAccountNumber: isBank ? d.bankAccountNumber.replace(/[\s-]/g, "") : "",
  };
}

function validatePayment(details: PaymentDetails): PaymentErrors {
  const d = normalizePayment(details);
  const errors: PaymentErrors = {};
  if (!d.payoutMethod) return { payoutMethod: "Choose how you want to be paid." };
  if (d.payoutMethod === "bank") {
    if (d.accountName.length < 2) errors.accountName = "Enter the account holder's name.";
    if (d.bankName.length < 2) errors.bankName = "Enter your bank's name.";
    if (!/^\d{8,20}$/.test(d.bankAccountNumber)) errors.bankAccountNumber = "Enter an account number of 8 to 20 digits.";
  } else if (!/^0[235]\d{8}$/.test(d.mobileMoneyNumber)) {
    errors.mobileMoneyNumber = "Enter a Ghana mobile number, such as 0241234567 or +233241234567.";
  }
  return errors;
}

async function request(apiBase: string, token: string, body?: PaymentDetails) {
  const response = await fetch(`${apiBase}/api/sellers/auth/payment-details`, {
    method: body ? "PUT" : "GET",
    credentials: "include",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "Could not reach your payment details. Try again.");
  const saved = data?.paymentDetails;
  return saved ? ({ ...EMPTY_PAYMENT, ...saved } as PaymentDetails) : null;
}

const loadPayment = (apiBase: string, token: string) => request(apiBase, token);
const savePayment = (apiBase: string, token: string, d: PaymentDetails) =>
  request(apiBase, token, normalizePayment(d));

type Props = {
  value: PaymentDetails;
  errors: PaymentErrors;
  loading: boolean;
  saving: boolean;
  message: string;
  onChange: (value: PaymentDetails) => void;
  onSave: () => void;
};

function PaymentDetailsSection({ value, errors, loading, saving, message, onChange, onSave }: Props) {
  function field(key: Exclude<keyof PaymentDetails, "payoutMethod">, label: string, placeholder: string, mode: "text" | "tel" | "numeric" = "text") {
    return (
      <label className="block text-[13px] font-bold text-[#30243F]">
        {label}
        <input
          type={mode === "tel" ? "tel" : "text"}
          inputMode={mode}
          value={value[key]}
          placeholder={placeholder}
          aria-invalid={Boolean(errors[key])}
          aria-describedby={errors[key] ? `${key}-error` : undefined}
          onChange={(event) => onChange({ ...value, [key]: event.target.value })}
          className="mt-2 h-[54px] w-full rounded-2xl border border-[#EAE8F0] bg-[#FAFAFC] px-4 text-[16px] font-medium text-[#251A36] outline-none transition focus:border-[#5420A8] focus:bg-white focus:ring-4 focus:ring-[#5420A8]/[0.07]"
        />
        {errors[key] && (
          <span id={`${key}-error`} className="mt-1.5 block text-[11px] font-medium text-red-700">{errors[key]}</span>
        )}
      </label>
    );
  }

  return (
    <section id="payment-details" className="scroll-mt-20 rounded-[26px] border border-[#F0EDF4] bg-white p-5 shadow-[0_4px_20px_rgba(36,19,63,0.025)] sm:p-6">
      <h3 className="text-[15px] font-extrabold">How should we pay you?</h3>
      <p className="mt-1 text-[11px] leading-5 text-[#96909F]">
        Choose where you want to receive your earnings from Koombo sales. Make sure your payment details are correct.
      </p>

      <fieldset disabled={loading || saving} className="mt-5 space-y-5 disabled:opacity-60">
        <legend className="sr-only">Payout method</legend>

        <div className="grid grid-cols-2 gap-3">
          {METHODS.map((method) => {
            const selected = value.payoutMethod === method.id;
            return (
              <label
                key={method.id}
                className={`relative flex cursor-pointer flex-col items-start gap-3 rounded-2xl border-2 p-4 transition focus-within:ring-4 focus-within:ring-[#5420A8]/20 ${selected ? "border-[#5420A8] bg-[#F5F1FA]" : "border-[#EAE8F0] hover:border-[#BBA8DB]"}`}
              >
                <input
                  type="radio"
                  name="payoutMethod"
                  className="sr-only"
                  checked={selected}
                  onChange={() => onChange({ ...value, payoutMethod: method.id })}
                />
                <span aria-hidden="true" className={`flex h-10 w-12 items-center justify-center rounded-xl text-[13px] font-black ${method.style}`}>{method.badge}</span>
                <span className="text-[12px] font-extrabold">{method.label}</span>
                <span aria-hidden="true" className={`absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border text-[11px] font-bold ${selected ? "border-[#5420A8] bg-[#5420A8] text-white" : "border-[#D5CFDF] text-transparent"}`}>✓</span>
              </label>
            );
          })}
        </div>
        {errors.payoutMethod && <p role="alert" className="text-[11px] font-medium text-red-700">{errors.payoutMethod}</p>}

        {value.payoutMethod && (
          <div className="grid gap-4 sm:grid-cols-2">
            {value.payoutMethod === "bank" ? (
              <>
                {field("accountName", "Account holder name", "Name on the account")}
                {field("bankName", "Bank name", "e.g. GCB Bank")}
                {field("bankAccountNumber", "Account number", "Your account number", "numeric")}
              </>
            ) : (
              field("mobileMoneyNumber", "Mobile money number", "0241234567 or +233241234567", "tel")
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onSave}
          className="h-12 w-full rounded-xl bg-[#F1EBFA] text-[12px] font-extrabold text-[#5420A8] transition hover:bg-[#E8DEF6]"
        >
          {saving ? "Saving payment details..." : "Save payment details"}
        </button>
      </fieldset>

      <p role="status" className="mt-3 text-center text-[11px] text-[#746783]">
        {loading ? "Loading your payment details..." : message}
      </p>
    </section>
  );
}

async function extractVideoFrames(file: File): Promise<File[]> {
  const sourceUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "metadata";
  video.muted = true;
  video.playsInline = true;
  video.src = sourceUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      const finish = (error?: Error) => {
        window.clearTimeout(timeout);
        video.onloadeddata = null;
        video.onerror = null;
        error ? reject(error) : resolve();
      };
      const timeout = window.setTimeout(() => finish(new Error("Timed out reading this video. Try a shorter or different file.")), 15000);
      video.onloadeddata = () => finish();
      video.onerror = () => finish(new Error("Could not read this video. Try another file."));
    });

    if (!Number.isFinite(video.duration) || video.duration <= 0) {
      throw new Error("This video has no readable frames. Try another video.");
    }

    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1280 / Math.max(video.videoWidth || 640, video.videoHeight || 640));
    canvas.width = Math.round((video.videoWidth || 640) * scale);
    canvas.height = Math.round((video.videoHeight || 640) * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare video frames for analysis.");

    const sampleTimes = [0, 0.25, 0.5, 0.75]
      .map((fraction) => Math.min(video.duration * fraction, Math.max(0, video.duration - 0.1)))
      .filter((time, index, values) => values.findIndex((value) => Math.abs(value - time) < 0.1) === index);
    const frames: File[] = [];

    for (const [index, time] of sampleTimes.entries()) {
      await new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(() => finish(new Error("Timed out reading a video frame.")), 10000);
        const finish = (error?: Error) => {
          window.clearTimeout(timeout);
          video.onseeked = null;
          video.onerror = null;
          error ? reject(error) : resolve();
        };
        video.onseeked = () => finish();
        video.onerror = () => finish(new Error("Could not read a frame from this video."));
        video.currentTime = time;
        if (Math.abs(video.currentTime - time) < 0.01) finish();
      });

      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
      if (!blob || blob.size === 0) throw new Error("Could not prepare a video frame for AI analysis.");
      frames.push(new File([blob], `video-frame-${index + 1}.jpg`, { type: "image/jpeg" }));
    }

    if (!frames.length) throw new Error("No usable frames could be read from this video.");
    return frames;
  } finally {
    video.pause();
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(sourceUrl);
  }
}

export default function CreateListingPage() {
  const router = useRouter();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const videoPreviewRef = useRef("");
  const skipVideoPromptRef = useRef(false);

  const [seller, setSeller] = useState<Seller | null>(null);
  const [dragging, setDragging] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [photoProgress, setPhotoProgress] = useState<number[]>([]);
  const [replacementPhotoIndex, setReplacementPhotoIndex] = useState<number | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState("");
  const [videoPromptOpen, setVideoPromptOpen] = useState(false);
  const [mediaMode, setMediaMode] = useState<"photos" | "video">("photos");

  const [aiBusy, setAiBusy] = useState(false);
  const [aiProgress, setAiProgress] = useState(0);
  const [aiStage, setAiStage] = useState("Preparing media");
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState<ProductForm>(INITIAL_FORM);
  const [showUsd, setShowUsd] = useState(false);
  const [usdRate, setUsdRate] = useState<number | null>(null);
  const [usdLoading, setUsdLoading] = useState(false);
  const [usdError, setUsdError] = useState("");

  const [aiGenerated, setAiGenerated] = useState(false);

  const [payment, setPayment] = useState<PaymentDetails>(EMPTY_PAYMENT);
  const [paymentErrors, setPaymentErrors] = useState<PaymentErrors>({});
  const [paymentLoading, setPaymentLoading] = useState(true);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");

  // Restore seller authentication
  useEffect(() => {
    const token =
      localStorage.getItem("seller_token") ||
      localStorage.getItem("token");

    if (!token) {
      router.replace("/seller/signin");
      return;
    }

    fetch(`${getApiBaseUrl()}/api/sellers/auth/me`, {
      credentials: "include",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (response) => {
        const data = await response.json().catch(() => null);

        if (response.status === 401) {
          router.replace("/seller/signin");
        } else if (response.ok) {
          setSeller(data?.seller || null);
        }
      })
      .catch(() => {
        setError("Unable to restore your seller account.");
      });
  }, [router]);

  // Prefill saved payout details.
  useEffect(() => {
    const token = localStorage.getItem("seller_token") || localStorage.getItem("token");
    if (!token) return;

    loadPayment(getApiBaseUrl(), token)
      .then((saved) => {
        if (saved) setPayment(saved);
      })
      .catch(() => setPaymentMessage("We couldn't load saved payment details. Enter them below or refresh."))
      .finally(() => setPaymentLoading(false));
  }, []);

  function changePayment(value: PaymentDetails) {
    setPayment(value);
    setPaymentErrors({});
    setPaymentMessage("");
  }

  // Validates and saves. Returns true only when the server accepted the details.
  async function persistPayment() {
    const errors = validatePayment(payment);
    setPaymentErrors(errors);
    if (Object.keys(errors).length) {
      document.getElementById("payment-details")?.scrollIntoView({ behavior: "smooth" });
      return false;
    }

    setPaymentSaving(true);
    setPaymentMessage("");
    try {
      const token = localStorage.getItem("seller_token") || localStorage.getItem("token") || "";
      const saved = await savePayment(getApiBaseUrl(), token, payment);
      if (saved) setPayment(saved);
      setPaymentMessage("Payment details saved.");
      return true;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not save payment details.";
      setPaymentMessage(message);
      setError(message);
      return false;
    } finally {
      setPaymentSaving(false);
    }
  }

  videoPreviewRef.current = videoPreview;

  // Keep the AI progress moving while media analysis is in flight, capped until success.
  useEffect(() => {
    if (!aiBusy) return;
    const timer = window.setInterval(() => {
      setAiProgress((current) => Math.min(90, current + 1));
    }, 250);
    return () => window.clearInterval(timer);
  }, [aiBusy]);

  useEffect(() => {
    if (!showUsd) return;
    const controller = new AbortController();
    setUsdLoading(true);
    setUsdError("");
    fetch("https://open.er-api.com/v6/latest/GHS", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok || !Number.isFinite(Number(data?.rates?.USD))) {
          throw new Error("Exchange rates are currently unavailable.");
        }
        setUsdRate(Number(data.rates.USD));
      })
      .catch((cause) => {
        if (cause instanceof Error && cause.name === "AbortError") return;
        setUsdError(cause instanceof Error ? cause.message : "Could not load the exchange rate.");
        setUsdRate(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setUsdLoading(false);
      });
    return () => controller.abort();
  }, [showUsd]);

  // Clean up the local video preview when the page unmounts.
  useEffect(() => {
    return () => {
      if (videoPreviewRef.current) URL.revokeObjectURL(videoPreviewRef.current);
    };
  }, []);

  function updateField<K extends keyof ProductForm>(
    key: K,
    value: ProductForm[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function updatePhotoProgress(index: number, progress: number) {
    setPhotoProgress((current) => {
      const next = [...current];
      next[index] = progress;
      return next;
    });
  }

  function readPhoto(file: File, index: number) {
    const reader = new FileReader();
    reader.onprogress = (event) => {
      if (event.lengthComputable) {
        updatePhotoProgress(index, Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };
    reader.onload = () => {
      setPreviews((current) => {
        const next = [...current];
        next[index] = String(reader.result || "");
        return next;
      });
      updatePhotoProgress(index, 100);
    };
    reader.onerror = () => {
      setError(`Could not read ${file.name}. Please choose another photo.`);
      updatePhotoProgress(index, 0);
    };
    reader.readAsDataURL(file);
  }

  // Add product photos without nesting state updates inside a state updater.
  function addPhotos(files: FileList | File[], startAt = photos.length) {
    const incoming = Array.from(files);
    if (!incoming.length) return;
    const selected = incoming.filter((file) => file.type.startsWith("image/") && file.size <= 10 * 1024 * 1024);
    if (!selected.length) {
      setError(incoming.some((file) => file.size > 10 * 1024 * 1024)
        ? "Each photo must be 10 MB or smaller."
        : "Choose image files for the photo slots.");
      return;
    }
    const nextPhotos = [...photos];
    const nextPreviews = [...previews];
    const nextProgress = [...photoProgress];
    const reads: { file: File; index: number }[] = [];
    const requestedIndex = Math.min(startAt, nextPhotos.length);
    let cursor = 0;

    if (requestedIndex < nextPhotos.length) {
      nextPhotos[requestedIndex] = selected[0];
      nextPreviews[requestedIndex] = "";
      nextProgress[requestedIndex] = 0;
      reads.push({ file: selected[0], index: requestedIndex });
      cursor = 1;
    }

    for (; cursor < selected.length && nextPhotos.length < 5; cursor += 1) {
      const index = nextPhotos.length;
      nextPhotos.push(selected[cursor]);
      nextPreviews.push("");
      nextProgress.push(0);
      reads.push({ file: selected[cursor], index });
    }

    setPhotos(nextPhotos);
    setPreviews(nextPreviews);
    setPhotoProgress(nextProgress);
    reads.forEach(({ file, index }) => readPhoto(file, index));
    setError(incoming.some((file) => file.size > 10 * 1024 * 1024)
      ? "Each photo must be 10 MB or smaller."
      : incoming.some((file) => !file.type.startsWith("image/"))
        ? "Choose image files for the photo slots."
        : "");
  }

  function removePhoto(index: number) {
    setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index));
    setPreviews((current) => current.filter((_, photoIndex) => photoIndex !== index));
    setPhotoProgress((current) => current.filter((_, photoIndex) => photoIndex !== index));
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    const index = Number(event.currentTarget.dataset.slotIndex);
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length) addPhotos(event.dataTransfer.files, Number.isInteger(index) ? index : photos.length);
  }

  const readyPhotoCount = photoProgress.filter((progress) => progress >= 100).length;
  const overallPhotoProgress = Math.round(photoProgress.reduce((total, progress) => total + progress, 0) / 5);
  const originalPrice = Number(form.price);
  const discountPercent = Math.min(99, Math.max(0, Number(form.discountPercent) || 0));
  const buyerPrice = Number.isFinite(originalPrice) && originalPrice > 0
    ? Math.round(originalPrice * (1 - discountPercent / 100) * 100) / 100
    : 0;

  function addVideo(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setError("Choose a video file to use video mode.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError("Videos must be 50 MB or smaller.");
      return;
    }
    setVideo(file);
    setVideoPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
    setError("");
  }

  function removeVideo() {
    setVideo(null);
    setVideoPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return "";
    });
  }

  // Shuri AI product analysis
  async function analyze() {
    if (mediaMode === "photos" && !photos.length) {
      setError("Upload at least one product photo first.");
      return;
    }
    if (mediaMode === "video" && !video) {
      setError("Upload a product video first.");
      return;
    }

    const token = localStorage.getItem("seller_token") || localStorage.getItem("token");
    if (!token) {
      setError("Your seller session has expired. Sign in again to use AI analysis.");
      router.replace("/seller/signin");
      return;
    }

    setAiBusy(true);
    setAiProgress(0);
    setAiStage("Preparing media");
    setError("");

    try {
      const body = new FormData();
      const analysisImages = mediaMode === "video" && video
        ? await extractVideoFrames(video)
        : photos;
      if (!analysisImages.length || analysisImages.length > 5) {
        throw new Error("AI analysis needs between one and five readable product images or video frames.");
      }
      const totalBytes = analysisImages.reduce((total, image) => total + image.size, 0);
      if (analysisImages.some((image) => !image.type.startsWith("image/") || image.size > 10 * 1024 * 1024) || totalBytes > 50 * 1024 * 1024) {
        throw new Error("Use up to five images (10 MB each, 50 MB total) for AI analysis.");
      }
      body.append("mediaType", mediaMode);
      analysisImages.forEach((image) => body.append("images", image, image.name));
      setAiStage("Analyzing");

      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 90_000);
      let response: Response;
      try {
        response = await fetch("/api/listings", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body,
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timeout);
      }

      const responseText = await response.text();
      let data: any = null;
      try {
        data = responseText ? JSON.parse(responseText) : null;
      } catch {
        throw new Error(`AI service returned an unreadable response (HTTP ${response.status}).`);
      }

      if (!response.ok) {
        console.error("[seller-create-listing] AI analysis request failed", {
          status: response.status,
          code: data?.code,
          error: data?.error || data?.message,
        });
        throw new Error(
          data?.error ||
            data?.message ||
            "Shuri could not analyze this photo."
        );
      }

      const listing =
        data?.listing ||
        data?.extractedFields ||
        data?.formTemplate ||
        {};
      setAiStage("Filling details");
      setAiProgress(100);
      const suggestedPrice = listing.suggestedPrice ?? listing.price;
      const productDetails = Object.fromEntries(
        Object.entries(listing)
          .filter(([key, value]) => key in PRODUCT_DETAIL_LABELS && value != null && String(value).trim())
          .map(([key, value]) => [key, String(value).trim()]),
      );

      setForm((current) => ({
        ...current,
        title: String(
          listing.title ||
            listing.productTitle ||
            current.title
        ),
        description: String(
          listing.description ||
            listing.productDescription ||
            current.description
        ),
        category: String(
          listing.category || current.category
        ),
        subcategory: String(
          listing.subcategory ||
            listing.productType ||
            current.subcategory
        ),
        condition: String(
          listing.condition === "Like New" ? "Used - like new"
            : listing.condition === "Good" ? "Used - good"
              : listing.condition === "Fair" || listing.condition === "Poor" ? "Used - fair"
                : listing.condition || current.condition
        ),
        price: suggestedPrice != null && Number.isFinite(Number(suggestedPrice)) && Number(suggestedPrice) > 0
          ? String(suggestedPrice)
          : current.price,
        productDetails,
      }));

      setAiGenerated(true);
    } catch (cause) {
      setAiProgress(0);
      setAiStage("Preparing media");
      setError(
        cause instanceof Error && cause.name === "AbortError"
          ? "AI analysis took too long. Try fewer or smaller images, or try again shortly."
          : cause instanceof Error
            ? cause.message
            : "AI analysis failed. Please try again."
      );
    } finally {
      setAiBusy(false);
    }
  }

  // Submit product listing
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (photos.length < 5 || readyPhotoCount < 5) {
      setError(`Add and finish reading all 5 required product photos before submitting. ${readyPhotoCount} of 5 are ready.`);
      return;
    }

    if (
      !form.title.trim() ||
      !form.description.trim() ||
      Number(form.price) <= 0 ||
      !Number.isFinite(Number(form.price))
    ) {
      setError(
        "Please enter a product name, description and valid price."
      );
      return;
    }

    if (paymentLoading || paymentSaving) {
      setError("Your payment details are still processing. Try again in a moment.");
      return;
    }

    if (!video && !skipVideoPromptRef.current) {
      setVideoPromptOpen(true);
      return;
    }
    skipVideoPromptRef.current = false;

    setBusy(true);
    setError("");

    if (!(await persistPayment())) {
      setError("Check your payment details before submitting.");
      setBusy(false);
      return;
    }

    try {
      const token =
        localStorage.getItem("seller_token") ||
        localStorage.getItem("token") ||
        "";
      if (!token) {
        throw new Error("Your seller session has expired. Sign in again before uploading product media.");
      }

      const sellerId = String(
        seller?.id ||
          seller?._id ||
          localStorage.getItem("seller_id") ||
          ""
      );
      if (!sellerId) throw new Error("Seller identity is missing. Please sign in again.");

      const imageUrls: string[] = [];
      const videoUrls: string[] = [];
      const media: Array<Record<string, unknown>> = [];

      // Upload product photos
      for (const photo of photos) {
        const body = new FormData();
        body.append("file", photo);

        const response = await fetch("/api/upload", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body,
        });

        const data = await response.json().catch(() => null);

        if (!response.ok || !data?.url) {
          throw new Error(
            data?.error || `Could not upload ${photo.name}.`
          );
        }

        imageUrls.push(String(data.url));
        if (data.media) media.push(data.media);
      }

      if (video) {
        const body = new FormData();
        body.append("file", video, video.name);
        const response = await fetch("/api/upload", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body,
        });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.url) {
          throw new Error(data?.error || `Could not upload ${video.name}.`);
        }
        videoUrls.push(String(data.url));
        if (data.media) media.push(data.media);
      }

      const response = await fetch("/api/listings", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {}),
        },

        body: JSON.stringify({
          listingSource: "seller-dashboard",

          sellerId,
          sellerName: seller?.fullName || "Seller",
          businessName: seller?.businessName || "",
          sellerEmail: seller?.email || "seller@example.com",
          sellerPhone: seller?.phone || "",
          location: seller?.location || "",

          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category,
          subcategory:
            form.subcategory.trim() || form.category,

          condition: form.condition,
          price: buyerPrice,
          originalPrice,
          discountPercent,
          stock: Number(form.stock) || 0,
          ...form.productDetails,
          productDetails: form.productDetails,

          imageUrls,
          videoUrls,
          media,

          status: "pending",
          isActive: false,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.error || "Could not submit your listing."
        );
      }

      setSuccess(true);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Something went wrong."
      );
    } finally {
      setBusy(false);
    }
  }

  // Shared input styles
  const inputStyle =
    "mt-2 w-full h-[54px] rounded-2xl border border-[#EAE8F0] bg-[#FAFAFC] px-4 text-[14px] font-medium text-[#251A36] outline-none transition-all placeholder:text-[#A7A2B0] focus:border-[#5420A8] focus:bg-white focus:ring-4 focus:ring-[#5420A8]/[0.07]";

  const labelStyle =
    "block text-[13px] font-bold text-[#30243F]";

  // Success screen
  if (success) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#F8F7FB] px-5 text-[#24133F]">

        <div className="w-full max-w-[420px] rounded-[32px] bg-white p-8 text-center shadow-[0_12px_50px_rgba(36,19,63,0.07)]">

          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[26px] bg-[#E8F8EF] text-4xl text-[#159653]">
            ✓
          </div>

          <h1 className="mt-6 text-2xl font-black tracking-tight">
            You're all set!
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#898393]">
            Your product has been submitted successfully.
            Our team will review your listing before it goes live.
          </p>

          <button
            onClick={() => router.back()}
            className="mt-8 h-14 w-full rounded-2xl bg-[#5420A8] text-sm font-bold text-white shadow-lg shadow-[#5420A8]/20 transition hover:bg-[#431787]"
          >
            Back to dashboard
          </button>

        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[100dvh] bg-[#F8F7FB] pb-36 text-[#24133F]">

      {/* HEADER */}

      <header className="sticky top-0 z-30 border-b border-[#EFEDF3] bg-white/95 backdrop-blur-xl">

        <div className="mx-auto flex h-[68px] max-w-3xl items-center justify-between px-5">

          <button
            type="button"
            onClick={() => router.back()}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F3F8] text-xl transition hover:bg-[#EBE6F2]"
            aria-label="Go back"
          >
            ←
          </button>

          <div className="text-center">
            <h1 className="text-[15px] font-extrabold">
              Create listing
            </h1>
            <p className="text-[10px] font-medium text-[#96909F]">
              Koombo Seller
            </p>
          </div>

          <div className="flex h-9 items-center rounded-full bg-[#F1EBFA] px-3 text-[11px] font-bold text-[#5420A8]">
            NEW PRODUCT
          </div>

        </div>

      </header>

      <div className="mx-auto max-w-3xl px-4 sm:px-6">

        {/* INTRODUCTION */}

        <section className="pb-6 pt-7">

          <h2 className="text-[29px] font-black leading-[1.15] tracking-tight sm:text-4xl">
            What are you
            <br />
            selling today?
          </h2>

          <p className="mt-2 max-w-sm text-[13px] leading-6 text-[#898393]">
            Add your product details and let thousands
            of potential customers discover your business.
          </p>

        </section>

        <form id="create-listing-form" onSubmit={submit} className="space-y-5">

          {/* PRODUCT PHOTOS */}

          <section className="rounded-[26px] border border-[#F0EDF4] bg-white p-5 shadow-[0_4px_20px_rgba(36,19,63,0.025)] sm:p-6">

            <div className="flex items-center justify-between">

              <div>
                <h3 className="text-[15px] font-extrabold">
                  Product media
                </h3>

                <p className="mt-1 text-[11px] text-[#96909F]">
                  Add photos and a short video of your product.
                </p>
              </div>

              <span className="rounded-full bg-[#F4F1F8] px-3 py-1.5 text-[11px] font-bold text-[#5420A8]">
                {mediaMode === "photos" ? `${photos.length}/5 photos` : video ? "1 video" : "No video"}
              </span>

            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-[#F5F2F8] p-1.5">
              <button
                type="button"
                onClick={() => setMediaMode("photos")}
                className={`h-11 rounded-xl text-[12px] font-extrabold transition ${mediaMode === "photos" ? "bg-white text-[#5420A8] shadow-sm" : "text-[#777080]"}`}
              >
                Photos
              </button>
              <button
                type="button"
                onClick={() => setMediaMode("video")}
                className={`h-11 rounded-xl text-[12px] font-extrabold transition ${mediaMode === "video" ? "bg-white text-[#5420A8] shadow-sm" : "text-[#777080]"}`}
              >
                Video
              </button>
            </div>

            {/* MEDIA UPLOAD AREA */}

            {mediaMode === "photos" ? (
              <>
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {Array.from({ length: 5 }, (_, index) => {
                    const hasPhoto = Boolean(photos[index]);
                    const progress = photoProgress[index] || 0;
                    return (
                      <div
                        key={index}
                        data-slot-index={index}
                        role="button"
                        tabIndex={0}
                        aria-label={hasPhoto ? `Replace photo ${index + 1}` : `Add photo ${index + 1}`}
                        onClick={() => {
                          setReplacementPhotoIndex(index);
                          fileInputRef.current?.click();
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setReplacementPhotoIndex(index);
                            fileInputRef.current?.click();
                          }
                        }}
                        onDragOver={(event) => {
                          event.preventDefault();
                          setDragging(true);
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={handleDrop}
                        className={`relative aspect-square cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed transition ${
                          dragging ? "border-[#5420A8] bg-[#F2ECFA]" : "border-[#DDD4EB] bg-[#FAF8FD] hover:border-[#5420A8] hover:bg-[#F7F3FC]"
                        }`}
                      >
                        {previews[index] ? (
                          <img src={previews[index]} alt={`Product photo ${index + 1}`} className="h-full w-full object-cover" />
                        ) : (
                          <span className="flex h-full flex-col items-center justify-center gap-2 p-3 text-center">
                            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#EEE7F8] text-sm font-black text-[#5420A8]">{index + 1}</span>
                            <span className="text-[11px] font-bold text-[#777080]">{hasPhoto ? "Reading photo…" : `Photo ${index + 1}`}</span>
                            <span className="text-[10px] text-[#96909F]">Tap or drop · max 10 MB</span>
                          </span>
                        )}
                        <span className="absolute left-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-white/95 text-[10px] font-black text-[#5420A8] shadow-sm">{index + 1}</span>
                        {index === 0 && hasPhoto && (
                          <span className="absolute bottom-2 left-2 rounded-md bg-black/65 px-2 py-1 text-[9px] font-bold text-white">COVER</span>
                        )}
                        {hasPhoto && progress < 100 && (
                          <span className="absolute inset-x-2 bottom-2 rounded-full bg-black/55 p-1" aria-label={`Reading photo ${index + 1}: ${progress}%`}>
                            <span className="block h-1.5 overflow-hidden rounded-full bg-white/40">
                              <span className="block h-full rounded-full bg-white transition-[width] duration-200" style={{ width: `${progress}%` }} />
                            </span>
                          </span>
                        )}
                        {hasPhoto && progress >= 100 && (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              removePhoto(index);
                            }}
                            className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/65 text-sm text-white"
                            aria-label={`Remove photo ${index + 1}`}
                          >×</button>
                        )}
                      </div>
                    );
                  })}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => {
                    if (event.target.files) {
                      addPhotos(event.target.files, replacementPhotoIndex ?? photos.length);
                      event.target.value = "";
                    }
                    setReplacementPhotoIndex(null);
                  }}
                />
                <div className="mt-4 rounded-2xl bg-[#F5F1FA] p-3" aria-live="polite">
                  <div className="mb-2 flex items-center justify-between gap-3 text-[11px] font-bold text-[#5420A8]">
                    <span>{readyPhotoCount} of 5 photos ready</span>
                    <span>{overallPhotoProgress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#E4D9F1]">
                    <div className="h-full rounded-full bg-[#5420A8] transition-[width] duration-500 ease-out" style={{ width: `${overallPhotoProgress}%` }} />
                  </div>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="mt-5 flex min-h-[190px] w-full flex-col items-center justify-center rounded-[22px] border-2 border-dashed border-[#DDD4EB] bg-[#FAF8FD] p-5 text-center transition hover:border-[#5420A8] hover:bg-[#F7F3FC]"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-[#EEE7F8] text-2xl text-[#5420A8]">▶</span>
                  <span className="mt-4 text-[14px] font-extrabold">{video ? "Replace product video" : "Add a product video"}</span>
                  <span className="mt-1 text-[11px] text-[#96909F]">Shuri samples frames from the video to draft your listing.</span>
                  <span className="mt-3 rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-[#777080] shadow-sm">MP4, MOV or WEBM · Maximum 50 MB</span>
                </button>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(event) => {
                    addVideo(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
                {videoPreview && (
                  <div className="relative mt-4 overflow-hidden rounded-2xl bg-black">
                    <video src={videoPreview} controls playsInline className="max-h-72 w-full object-contain" />
                    <button
                      type="button"
                      onClick={removeVideo}
                      className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white"
                      aria-label="Remove product video"
                    >
                      ×
                    </button>
                    <p className="truncate bg-[#F8F6FB] px-3 py-2 text-[11px] font-medium text-[#746783]">{video?.name}</p>
                  </div>
                )}
              </>
            )}

            {/* AUTO-FILL WITH SHURI AI */}

            <div className="mt-5">
              <button
                type="button"
                onClick={analyze}
                disabled={aiBusy || (mediaMode === "photos" ? photos.length === 0 : !video)}
                className="flex h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#5420A8] text-[13px] font-extrabold text-white transition hover:bg-[#431787] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {aiBusy ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Filling in your details...
                  </>
                ) : (
                  <>
                    <AiSparkles className="h-5 w-5" />
                    {aiGenerated ? "Auto-fill again" : "Auto-fill product details"}
                  </>
                )}
              </button>

              <p role="status" className="mt-2 text-center text-[11px] leading-5 text-[#746783]">
                {aiGenerated
                  ? "Details filled in. Check them and the price before submitting."
                  : (mediaMode === "photos" ? photos.length > 0 : video)
                    ? "List faster: one tap and Shuri AI fills in your product details."
                    : `List faster: add a ${mediaMode === "photos" ? "photo" : "video"}, then tap to auto-fill your details.`}
              </p>

              {(aiBusy || (aiProgress > 0 && !error)) && (
                <div className="mt-4 rounded-2xl border border-[#EAE2F4] bg-white p-3" aria-live="polite">
                  <div className="mb-2 flex items-center justify-between text-[11px] font-extrabold text-[#5420A8]">
                    <span>{aiStage}</span>
                    <span>{aiProgress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#EAE2F4]">
                    <div className="h-full rounded-full bg-[#5420A8] transition-[width] duration-300 ease-out" style={{ width: `${aiProgress}%` }} />
                  </div>
                  <ol className="mt-3 grid grid-cols-3 gap-1 text-center text-[9px] font-bold sm:text-[10px]">
                    {["Preparing media", "Analyzing", "Filling details"].map((stage, index) => {
                      const currentIndex = ["Preparing media", "Analyzing", "Filling details"].indexOf(aiStage);
                      const complete = aiProgress === 100 || index < currentIndex;
                      const active = index === currentIndex;
                      return <li key={stage} className={complete || active ? "text-[#5420A8]" : "text-[#A7A2B0]"}>{complete ? "✓ " : active ? "• " : "○ "}{stage}</li>;
                    })}
                  </ol>
                </div>
              )}

              <p className="mt-3 rounded-xl bg-[#F5F1FA] px-3 py-2 text-center text-[11px] leading-5 text-[#5420A8]">
                {video ? (
                  "Video added. It helps buyers find you in Discovery."
                ) : (
                  <>
                    Get discovered more in Discovery.{" "}
                    {mediaMode === "photos" ? (
                      <button type="button" onClick={() => setMediaMode("video")} className="font-extrabold underline">
                        Add a video too
                      </button>
                    ) : (
                      <strong>Upload a product video.</strong>
                    )}
                  </>
                )}
              </p>
            </div>

          </section>

          {/* PRODUCT INFORMATION */}

          <section className="rounded-[26px] border border-[#F0EDF4] bg-white p-5 shadow-[0_4px_20px_rgba(36,19,63,0.025)] sm:p-6">

            <div className="mb-5">
              <h3 className="text-[15px] font-extrabold">
                Product information
              </h3>

              <p className="mt-1 text-[11px] text-[#96909F]">
                Tell customers what you're offering.
              </p>
            </div>

            <div className="space-y-5">

              {/* PRODUCT NAME */}

              <label className={labelStyle}>
                Product name

                <input
                  required
                  maxLength={100}
                  value={form.title}
                  onChange={(event) =>
                    updateField("title", event.target.value)
                  }
                  placeholder="e.g. Apple iPhone 14 Pro"
                  className={inputStyle}
                />

                <span className="mt-1.5 block text-right text-[10px] font-medium text-[#A7A2B0]">
                  {form.title.length}/100
                </span>

              </label>

              {/* DESCRIPTION */}

              <label className={labelStyle}>
                Product description

                <textarea
                  required
                  rows={5}
                  maxLength={1500}
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  placeholder="Describe your product, its features, benefits and anything customers should know..."
                  className="mt-2 w-full resize-none rounded-2xl border border-[#EAE8F0] bg-[#FAFAFC] px-4 py-4 text-[13px] font-medium leading-6 text-[#251A36] outline-none transition placeholder:text-[#A7A2B0] focus:border-[#5420A8] focus:bg-white focus:ring-4 focus:ring-[#5420A8]/[0.07]"
                />

                <span className="mt-1.5 block text-right text-[10px] font-medium text-[#A7A2B0]">
                  {form.description.length}/1500
                </span>

              </label>

              {/* CATEGORY */}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                <label className={labelStyle}>
                  Category

                  <select
                    value={form.category}
                    onChange={(event) =>
                      updateField("category", event.target.value)
                    }
                    className={inputStyle}
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>

                </label>

                <label className={labelStyle}>
                  Subcategory

                  <input
                    value={form.subcategory}
                    onChange={(event) =>
                      updateField("subcategory", event.target.value)
                    }
                    placeholder="e.g. Smartphones"
                    className={inputStyle}
                  />

                </label>

              </div>

              {Object.keys(form.productDetails).length > 0 && (
                <fieldset className="rounded-2xl border border-[#EEE8F5] bg-[#FAF8FD] p-4">
                  <legend className="px-2 text-[12px] font-extrabold text-[#5420A8]">Product specifications</legend>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {Object.entries(form.productDetails).map(([key, value]) => (
                      <label key={key} className={labelStyle}>
                        {PRODUCT_DETAIL_LABELS[key] || key}
                        <input
                          value={value}
                          onChange={(event) => updateField("productDetails", {
                            ...form.productDetails,
                            [key]: event.target.value,
                          })}
                          className={inputStyle}
                        />
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              {/* CONDITION */}

              <label className={labelStyle}>
                Product condition

                <select
                  value={form.condition}
                  onChange={(event) =>
                    updateField("condition", event.target.value)
                  }
                  className={inputStyle}
                >
                  {CONDITIONS.map((condition) => (
                    <option key={condition} value={condition}>
                      {condition}
                    </option>
                  ))}
                </select>

              </label>

            </div>

          </section>

          <PaymentDetailsSection
            value={payment}
            errors={paymentErrors}
            loading={paymentLoading}
            saving={paymentSaving}
            message={paymentMessage}
            onChange={changePayment}
            onSave={persistPayment}
          />

          {/* PRICING */}

          <section className="rounded-[26px] border border-[#F0EDF4] bg-white p-5 shadow-[0_4px_20px_rgba(36,19,63,0.025)] sm:p-6">

            <div className="mb-5">
              <h3 className="text-[15px] font-extrabold">
                Pricing & inventory
              </h3>

              <p className="mt-1 text-[11px] text-[#96909F]">
                Set your selling price and available quantity.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

              {/* PRICE */}

              <label className={labelStyle}>
                Original price

                <div className="mt-2 flex h-[58px] items-center overflow-hidden rounded-2xl border border-[#EAE8F0] bg-[#FAFAFC] transition focus-within:border-[#5420A8] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#5420A8]/[0.07]">

                  <span className="flex h-full items-center border-r border-[#EAE8F0] px-4 text-[13px] font-extrabold text-[#5420A8]">
                    GH₵
                  </span>

                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    inputMode="decimal"
                    value={form.price}
                    onChange={(event) =>
                      updateField("price", event.target.value)
                    }
                    placeholder="0.00"
                    className="h-full w-full bg-transparent px-3 text-[17px] font-extrabold outline-none placeholder:text-[#C1BCC9]"
                  />

                </div>

              </label>

              <label className={labelStyle}>
                Discount (optional)
                <div className="mt-2 flex h-[54px] items-center overflow-hidden rounded-2xl border border-[#EAE8F0] bg-[#FAFAFC] focus-within:border-[#5420A8] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#5420A8]/[0.07]">
                  <input
                    type="number"
                    min="0"
                    max="99"
                    step="1"
                    inputMode="numeric"
                    value={form.discountPercent}
                    onChange={(event) => updateField("discountPercent", event.target.value === "" ? "" : String(Math.min(99, Math.max(0, Number(event.target.value)))))}
                    placeholder="0"
                    className="h-full w-full bg-transparent px-4 text-[17px] font-extrabold outline-none placeholder:text-[#C1BCC9]"
                  />
                  <span className="flex h-full items-center border-l border-[#EAE8F0] px-4 text-[13px] font-extrabold text-[#5420A8]">%</span>
                </div>
                <span className="mt-1.5 block text-[10px] font-medium text-[#96909F]">Enter 0–99%. The buyer price updates automatically.</span>
              </label>

              {/* STOCK */}

              <label className={labelStyle}>
                Available stock

                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={form.stock}
                  onChange={(event) =>
                    updateField("stock", event.target.value)
                  }
                  placeholder="1"
                  className={inputStyle}
                />

              </label>

            </div>

            <div className="mt-5 rounded-2xl bg-[#F5F1FA] p-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="m-0 text-[11px] font-bold text-[#746783]">Price buyers pay</p>
                  <p className="m-0 mt-1 text-[21px] font-black text-[#5420A8]">GH₵{buyerPrice.toFixed(2)}</p>
                  {discountPercent > 0 && originalPrice > 0 && <p className="m-0 text-[11px] text-[#96909F] line-through">GH₵{originalPrice.toFixed(2)} before discount</p>}
                </div>
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-[12px] font-bold text-[#30243F]">
                  <input type="checkbox" checked={showUsd} onChange={(event) => setShowUsd(event.target.checked)} className="h-4 w-4 accent-[#5420A8]" />
                  Also show US dollars
                </label>
              </div>
              {showUsd && (
                <div className="mt-3 border-t border-[#E7DFF1] pt-3 text-[11px] leading-5 text-[#746783]" aria-live="polite">
                  {usdLoading ? (
                    <p className="m-0">Loading GHS/USD exchange rate…</p>
                  ) : usdError ? (
                    <p className="m-0 text-red-700">{usdError}</p>
                  ) : usdRate ? (
                    <>
                      <p className="m-0 font-bold text-[#5420A8]">Price buyers pay: ${(buyerPrice * usdRate).toFixed(2)} USD</p>
                      {discountPercent > 0 && originalPrice > 0 && <p className="m-0">Original price: ${(originalPrice * usdRate).toFixed(2)} USD</p>}
                      <p className="m-0">Rate: 1 GHS = {usdRate.toFixed(6)} USD</p>
                    </>
                  ) : null}
                  <a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer" className="mt-1 inline-block font-semibold text-[#5420A8] underline">Rates by Exchange Rate API</a>
                </div>
              )}
            </div>

            {/* PRICE INFORMATION */}

            <div className="mt-5 flex gap-3 rounded-2xl bg-[#F5F1FA] p-4">

              <span className="text-lg">💡</span>

              <p className="text-[11px] leading-5 text-[#746783]">
                Set a competitive price to attract more buyers.
                Make sure your stock quantity reflects your
                actual available inventory.
              </p>

            </div>

          </section>

          {/* ERROR MESSAGE */}

          {error && (

            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-[12px] font-medium leading-5 text-red-700"
            >
              <span className="text-base">!</span>
              <p>{error}</p>
            </div>

          )}

          {/* REVIEW NOTICE */}

          <div className="flex items-start gap-3 rounded-2xl border border-[#EAE5F2] bg-white p-4">

            <span className="text-lg">🛡️</span>

            <div>
              <p className="text-[12px] font-extrabold">
                Quality review
              </p>

              <p className="mt-1 text-[11px] leading-5 text-[#96909F]">
                Your listing will be reviewed by Koombo before
                becoming visible to customers.
              </p>
            </div>

          </div>

          {/* DESKTOP SUBMIT BUTTON */}

          <button
            type="submit"
            disabled={busy}
            className="hidden h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#5420A8] text-[13px] font-extrabold text-white shadow-lg shadow-[#5420A8]/20 transition hover:bg-[#431787] disabled:opacity-60 sm:flex"
          >
            {busy ? "Uploading and submitting..." : "Submit listing for review →"}
          </button>

        </form>

      </div>

      {videoPromptOpen && !video && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-[#1E1033]/65 p-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="video-prompt-title" className="w-full max-w-sm overflow-hidden rounded-[26px] bg-white shadow-2xl">
            {previews[0] && <img src={previews[0]} alt="Cover photo for your listing" className="h-48 w-full object-cover" />}
            <div className="p-5">
              <p className="m-0 text-[11px] font-extrabold uppercase tracking-wide text-[#5420A8]">More discovery</p>
              <h2 id="video-prompt-title" className="mb-0 mt-1 text-[19px] font-black text-[#24133F]">Add a video to help more buyers discover this product</h2>
              <p className="mb-0 mt-2 text-[12px] leading-5 text-[#746783]">A short product video can help your listing stand out. You can still submit with your five photos only.</p>
              <div className="mt-5 grid gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setVideoPromptOpen(false);
                    setMediaMode("video");
                    window.setTimeout(() => videoInputRef.current?.click(), 0);
                  }}
                  className="min-h-12 rounded-xl border-0 bg-[#5420A8] px-4 text-[13px] font-extrabold text-white hover:bg-[#431787]"
                >Add video</button>
                <button
                  type="button"
                  onClick={() => {
                    setVideoPromptOpen(false);
                    skipVideoPromptRef.current = true;
                    (document.getElementById("create-listing-form") as HTMLFormElement | null)?.requestSubmit();
                  }}
                  className="min-h-12 rounded-xl border border-[#EAE8F0] bg-white px-4 text-[13px] font-bold text-[#5420A8]"
                >Submit without video</button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* STICKY MOBILE BOTTOM ACTION */}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#EEEAF2] bg-white/95 px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl sm:hidden">

        <div className="mx-auto max-w-3xl">

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              const formElement = document.querySelector("form");

              if (formElement) {
                if (!formElement.reportValidity()) return;

                formElement.requestSubmit();
              }
            }}
            className="flex h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#5420A8] text-[13px] font-extrabold text-white shadow-lg shadow-[#5420A8]/20 transition active:scale-[0.98] disabled:opacity-60"
          >

            {busy ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Uploading your listing...
              </>
            ) : (
              <>Submit listing for review <span>→</span></>
            )}

          </button>

          <p className="mt-2 text-center text-[9px] font-medium text-[#A7A2B0]">
            Your product will be reviewed before publishing.
          </p>

        </div>

      </div>

    </main>
  );
}