
"use client";

import {
  FormEvent,
  useEffect,
  useRef,
  useState,
  DragEvent,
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
  stock: string;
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
  stock: "1",
};

async function extractVideoFrames(file: File): Promise<File[]> {
  const sourceUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "metadata";
  video.muted = true;
  video.playsInline = true;
  video.src = sourceUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error("Could not read this video. Try another file."));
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
      if (blob) frames.push(new File([blob], `video-frame-${index + 1}.jpg`, { type: "image/jpeg" }));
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
  const previewsRef = useRef<string[]>([]);
  const videoPreviewRef = useRef("");

  const [seller, setSeller] = useState<Seller | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState("");
  const [mediaMode, setMediaMode] = useState<"photos" | "video">("photos");

  const [aiBusy, setAiBusy] = useState(false);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [form, setForm] = useState<ProductForm>(INITIAL_FORM);

  const [aiGenerated, setAiGenerated] = useState(false);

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

  previewsRef.current = previews;
  videoPreviewRef.current = videoPreview;

  // Clean up local media previews when the page unmounts.
  useEffect(() => {
    return () => {
      previewsRef.current.forEach((url) => URL.revokeObjectURL(url));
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

  // Add product photos
  function addPhotos(files: FileList | File[]) {
    const selected = Array.from(files).filter((file) =>
      file.type.startsWith("image/")
    );

    setPhotos((current) => {
      const remaining = Math.max(0, 5 - current.length);
      const additions = selected.slice(0, remaining);

      setPreviews((previous) => [
        ...previous,
        ...additions.map((file) => URL.createObjectURL(file)),
      ]);

      return [...current, ...additions];
    });

    setError("");
  }

  function removePhoto(index: number) {
    setPhotos((current) => current.filter((_, i) => i !== index));

    setPreviews((current) => {
      URL.revokeObjectURL(current[index]);

      return current.filter((_, i) => i !== index);
    });
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);

    addPhotos(event.dataTransfer.files);
  }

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

    setAiBusy(true);
    setError("");

    try {
      const body = new FormData();
      const analysisImages = mediaMode === "video" && video
        ? await extractVideoFrames(video)
        : photos;
      body.append("mediaType", mediaMode);
      analysisImages.forEach((image) => body.append("images", image, image.name));
      const token = localStorage.getItem("seller_token") || localStorage.getItem("token");

      const response = await fetch("/api/listings", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body,
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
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
        price: String(
          listing.price || listing.suggestedPrice || current.price
        ),
      }));

      setAiGenerated(true);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "AI analysis failed."
      );
    } finally {
      setAiBusy(false);
    }
  }

  // Submit product listing
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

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

    setBusy(true);
    setError("");

    try {
      const imageUrls: string[] = [];
      const videoUrls: string[] = [];

      // Upload product photos
      for (const photo of photos) {
        const body = new FormData();
        body.append("file", photo);

        const response = await fetch("/api/upload", {
          method: "POST",
          body,
        });

        const data = await response.json().catch(() => null);

        if (!response.ok || !data?.url) {
          throw new Error(
            data?.error || `Could not upload ${photo.name}.`
          );
        }

        imageUrls.push(String(data.url));
      }

      if (video) {
        const body = new FormData();
        body.append("file", video, video.name);
        const response = await fetch("/api/upload", { method: "POST", body });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.url) {
          throw new Error(data?.error || `Could not upload ${video.name}.`);
        }
        videoUrls.push(String(data.url));
      }

      const token =
        localStorage.getItem("seller_token") ||
        localStorage.getItem("token") ||
        "";

      const sellerId = String(
        seller?.id ||
          seller?._id ||
          localStorage.getItem("seller_id") ||
          ""
      );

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
          price: Number(form.price),
          stock: Number(form.stock) || 0,

          imageUrls,
          videoUrls,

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

          <div className="inline-flex items-center gap-2 rounded-full bg-[#EEE7F8] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#5420A8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#5420A8]" />
            Seller workspace
          </div>

          <h2 className="mt-4 text-[29px] font-black leading-[1.15] tracking-tight sm:text-4xl">
            What are you
            <br />
            selling today?
          </h2>

          <p className="mt-2 max-w-sm text-[13px] leading-6 text-[#898393]">
            Add your product details and let thousands
            of potential customers discover your business.
          </p>

        </section>

        <form onSubmit={submit} className="space-y-5">

          {/* PRODUCT PHOTOS */}

          <section className="rounded-[26px] border border-[#F0EDF4] bg-white p-5 shadow-[0_4px_20px_rgba(36,19,63,0.025)] sm:p-6">

            <div className="flex items-center justify-between">

              <div>
                <h3 className="text-[15px] font-extrabold">
                  Product media
                </h3>

                <p className="mt-1 text-[11px] text-[#96909F]">
                  Add photos or a short video of your product.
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
                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => photos.length < 5 && fileInputRef.current?.click()}
                  className={`mt-5 flex min-h-[190px] cursor-pointer flex-col items-center justify-center rounded-[22px] border-2 border-dashed p-5 text-center transition-all ${
                    dragging
                      ? "border-[#5420A8] bg-[#F2ECFA]"
                      : "border-[#DDD4EB] bg-[#FAF8FD] hover:border-[#5420A8] hover:bg-[#F7F3FC]"
                  }`}
                >

                  <div className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-[#EEE7F8] text-2xl text-[#5420A8]">
                    ↑
                  </div>

                  <p className="mt-4 text-[14px] font-extrabold">Add product photos</p>

                  <p className="mt-1 text-[11px] text-[#96909F]">Tap to browse or drag and drop images</p>

                  <span className="mt-3 rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-[#777080] shadow-sm">
                    JPG, PNG or WEBP · Maximum 5 photos
                  </span>

                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => {
                    if (event.target.files) {
                      addPhotos(event.target.files);
                      event.target.value = "";
                    }
                  }}
                />

                {/* IMAGE PREVIEWS */}

                {previews.length > 0 && (

                  <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">

                {previews.map((url, index) => (

                  <div
                    key={url}
                    className="group relative aspect-square overflow-hidden rounded-2xl bg-[#F4F1F8]"
                  >

                    <img
                      src={url}
                      alt={`Product ${index + 1}`}
                      className="h-full w-full object-cover"
                    />

                    {index === 0 && (
                      <span className="absolute bottom-2 left-2 rounded-md bg-black/65 px-2 py-1 text-[9px] font-bold text-white">
                        COVER
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        removePhoto(index);
                      }}
                      className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-sm text-white"
                    >
                      ×
                    </button>

                  </div>

                ))}

                  </div>

                )}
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

            {/* SHURI AI */}

            <div className="mt-5 overflow-hidden rounded-[22px] bg-gradient-to-br from-[#35116F] to-[#6833B2] p-4 text-white sm:p-5">

              <div className="flex items-center justify-between">

                <div className="flex items-center gap-3">

                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-xl">
                    ✨
                  </div>

                  <div>
                    <p className="text-[14px] font-extrabold">
                      Meet Shuri AI
                    </p>

                    <p className="mt-1 text-[10px] text-white/70">
                      Your intelligent listing assistant
                    </p>
                  </div>

                </div>

                <span className="rounded-full bg-white/15 px-2.5 py-1 text-[9px] font-bold">
                  AI POWERED
                </span>

              </div>

              <p className="mt-4 text-[11px] leading-5 text-white/75">
                Upload {mediaMode === "video" ? "a product video" : "product photos"} and Shuri will help
                generate your product name, description,
                category and suggested details.
              </p>

              <button
                type="button"
                onClick={analyze}
                disabled={aiBusy || (mediaMode === "photos" ? photos.length === 0 : !video)}
                className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white text-[12px] font-extrabold text-[#5420A8] transition hover:bg-[#F3ECFC] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {aiBusy ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#5420A8] border-t-transparent" />
                    Shuri is analyzing...
                  </>
                ) : aiGenerated ? (
                  <>✓ Regenerate with Shuri AI</>
                ) : (
                  <>✦ Generate listing with AI →</>
                )}
              </button>

              {aiGenerated && (
                <p className="mt-3 text-center text-[10px] font-medium text-white/75">
                  AI suggestions added. Review before publishing.
                </p>
              )}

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
                Selling price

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