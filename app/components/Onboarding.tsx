"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

/**
 * Koombo seller onboarding: 0 Splash, 1 Welcome, 2 What you sell, 3 Location
 * Saves { businessType, businessTypes, location } to localStorage "seller_onboarding".
 */

const P = "#5420A8";
const INK = "#1f1235";
const MUTED = "#6b6480";
const SPLASH_IMAGE = "/o.jpeg";

const SPLASH = 0;
const WELCOME = 1;
const BUSINESS = 2;
const LOCATION = 3;

const LOCATIONS = ["Sunyani", "Kumasi", "Accra", "Takoradi", "Cape Coast", "Tamale", "Other Location"];

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function CartIcon() {
	return (
		<svg viewBox="0 0 24 24" className="h-6 w-6" {...stroke} aria-hidden="true">
			<path d="M3 4h2.5l2.2 10.5h9.6L19.5 8H7" />
			<circle cx="9" cy="19" r="1.4" fill="currentColor" />
			<circle cx="16.5" cy="19" r="1.4" fill="currentColor" />
		</svg>
	);
}

function ShopHeartIcon() {
	return (
		<svg viewBox="0 0 24 24" className="h-6 w-6" {...stroke} aria-hidden="true">
			<path d="M4 9 5.5 4h13L20 9M4 9c0 1.4 1.1 2.4 2.3 2.4S8.7 10.4 8.7 9c0 1.4 1.1 2.4 2.3 2.4s2.3-1 2.3-2.4c0 1.4 1.1 2.4 2.3 2.4s2.4-1 2.4-2.4c0 1.4 1.1 2.4 2.3 2.4S22 10.4 22 9" />
			<path d="M5.5 12v8h13v-8" />
			<path d="M12 18.2s-2.6-1.6-2.6-3.2a1.4 1.4 0 0 1 2.6-.6 1.4 1.4 0 0 1 2.6.6c0 1.6-2.6 3.2-2.6 3.2z" fill="currentColor" />
		</svg>
	);
}

function BagLogo({ className = "" }: { className?: string }) {
	return (
		<svg viewBox="0 0 64 72" className={className} fill="none" aria-hidden="true">
			<path d="M21 26v-5a11 11 0 0 1 22 0v5" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
			<path d="M9 26h46l3.5 38a4 4 0 0 1-4 4.4H9.5a4 4 0 0 1-4-4.4z" fill="#fff" />
			<path d="M25 37v22M25 49l15-12M30 47l11 12" stroke={P} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
		</svg>
	);
}

function Radio({ on }: { on: boolean }) {
	return (
		<span className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border-2 ${on ? "border-[#5420A8]" : "border-[#d3cbe0]"}`} aria-hidden="true">
			<span className={`h-2 w-2 rounded-full bg-[#5420A8] ${on ? "scale-100" : "scale-0"}`} />
		</span>
	);
}

function Dots({ active }: { active: number }) {
	return (
		<div className="flex justify-center gap-2" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={active}>
			{[1, 2, 3].map((n) => (
				<span key={n} className={`h-1.5 w-1.5 rounded-full ${n === active ? "bg-[#5420A8]" : "bg-[#d9d2e4]"}`} />
			))}
		</div>
	);
}

/* ---------- Pinterest-style business picker ---------- */
const BUSINESSES: { name: string; bg: string; art: ReactNode }[] = [
	{ name: "Fashion", bg: "#ffe3ea", art: <><path d="M38 14h6c0 8 12 8 12 0h6l-3 24 19 44c-14 8-42 8-56 0l19-44z" fill="#e5446d" /><path d="M41 38h18l-2 7H43z" fill="#8f1f40" /><path d="M46 46l-9 38M55 46l8 38" stroke="#ff86a4" strokeWidth="3" strokeLinecap="round" /></> },
	{ name: "Food & drinks", bg: "#fff0cc", art: <><path d="M14 46c0-32 58-32 58 0z" fill="#eda24a" /><path d="M28 32l4-2M42 27h5M55 32l4 2" stroke="#fff3d6" strokeWidth="3" strokeLinecap="round" /><path d="M12 50q8-8 15 0t15 0 15 0 17 0v5H12z" fill="#63a83c" /><rect x="13" y="56" width="60" height="11" rx="5" fill="#7a3f28" /><path d="M14 70h58c0 16-58 16-58 0z" fill="#eda24a" /><path d="M66 42h24l-4 42H70z" fill="#d93a3a" /><path d="M76 42l5-24h9" stroke="#2b1a40" strokeWidth="3" fill="none" /></> },
	{ name: "Phones & gadgets", bg: "#dcecff", art: <><rect x="22" y="12" width="40" height="74" rx="9" fill="#1d2440" /><rect x="26" y="16" width="32" height="66" rx="6" fill="#4d8dff" /><path d="M26 62l32-34v48q0 6-6 6H32q-6 0-6-6z" fill="#77aaff" /><rect x="35" y="19" width="14" height="4" rx="2" fill="#1d2440" /><path d="M58 66v-8a17 17 0 0 1 34 0v8" stroke="#f2603d" strokeWidth="5" fill="none" /><rect x="54" y="62" width="11" height="22" rx="5" fill="#f2603d" /><rect x="85" y="62" width="11" height="22" rx="5" fill="#f2603d" /></> },
	{ name: "Beauty & hair", bg: "#f8e0f7", art: <><rect x="24" y="46" width="24" height="40" rx="4" fill="#2b1a40" /><rect x="27" y="36" width="18" height="12" fill="#e9b64d" /><path d="M29 36V20l14-9v25z" fill="#d92f62" /><rect x="54" y="50" width="30" height="36" rx="9" fill="#b35fd0" /><rect x="62" y="34" width="14" height="18" rx="3" fill="#2b1a40" /><path d="M60 60v16" stroke="#e3b3f2" strokeWidth="4" strokeLinecap="round" /></> },
	{ name: "Shoes & bags", bg: "#dcf3e6", art: <><path d="M12 34c10 6 16 10 24 6l8-8 16 22c22 4 30 10 30 22H12z" fill="#1f9d6a" /><path d="M12 72h78v5q0 7-8 7H20q-8 0-8-7z" fill="#fff" /><path d="M48 46l-9 6M54 53l-9 6" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" /><path d="M66 76c0-12 10-18 24-17v17z" fill="#147a50" /></> },
	{ name: "Books & stationery", bg: "#efe8da", art: <><rect x="14" y="68" width="62" height="16" rx="3" fill="#2f5fb3" /><rect x="20" y="52" width="60" height="16" rx="3" fill="#d4573a" /><rect x="16" y="36" width="56" height="16" rx="3" fill="#e9ac2f" /><path d="M20 72h52v8H20zM26 56h50v8H26zM22 40h46v8H22z" fill="#fff8e8" /><path d="M78 24l10 4-16 40-9 7-1-11z" fill="#2b1a40" /></> },
	{ name: "Groceries", bg: "#eaf6d2", art: <><circle cx="36" cy="40" r="16" fill="#e5483c" /><path d="M36 26q2-10 10-10" stroke="#3f7d27" strokeWidth="4" fill="none" /><path d="M58 46L74 12q10 2 8 14L68 50z" fill="#f08a24" /><path d="M74 14l2-10M78 16l10-6" stroke="#3f7d27" strokeWidth="4" strokeLinecap="round" /><path d="M14 48h72l-9 36q-1 4-6 4H29q-5 0-6-4z" fill="#a9713e" /><path d="M20 60h60M23 72h54M36 50v36M50 50v36M64 50v36" stroke="#c99259" strokeWidth="3" /></> },
	{ name: "Home & furniture", bg: "#fde3d3", art: <><rect x="24" y="30" width="52" height="34" rx="12" fill="#e8825a" /><rect x="10" y="46" width="18" height="30" rx="8" fill="#c65c37" /><rect x="72" y="46" width="18" height="30" rx="8" fill="#c65c37" /><rect x="24" y="56" width="52" height="20" rx="5" fill="#f29b74" /><path d="M50 58v16" stroke="#c65c37" strokeWidth="2" /><path d="M20 76l-3 10M80 76l3 10" stroke="#5a3424" strokeWidth="5" strokeLinecap="round" /></> },
	{ name: "Repairs", bg: "#e3e8f1", art: <><path d="M24 20l56 56" stroke="#f2a62f" strokeWidth="13" strokeLinecap="round" /><path d="M16 12l18 6 2 14-14-2z" fill="#56627a" /><path d="M76 14a18 18 0 0 0-19 25L19 72a9 9 0 0 0 13 13l33-37a18 18 0 0 0 23-22L77 37 65 25z" fill="#7d8aa5" /><circle cx="26" cy="79" r="4" fill="#e3e8f1" /></> },
	{ name: "Design & printing", bg: "#d5f2f2", art: <><rect x="26" y="12" width="48" height="34" rx="3" fill="#fff" /><rect x="12" y="38" width="76" height="34" rx="9" fill="#34495e" /><circle cx="76" cy="48" r="3.5" fill="#5ee0a0" /><rect x="24" y="58" width="52" height="30" rx="3" fill="#fff" /><circle cx="39" cy="73" r="8" fill="#f2b51d" /><circle cx="50" cy="73" r="8" fill="#e5447a" opacity=".8" /><circle cx="61" cy="73" r="8" fill="#1fa9c9" opacity=".8" /></> },
	{ name: "Photography", bg: "#e6e0fc", art: <><path d="M32 30l7-12h22l7 12z" fill="#3b2d75" /><rect x="10" y="28" width="80" height="54" rx="10" fill="#5843a8" /><path d="M10 42h80v8H10z" fill="#3b2d75" /><circle cx="50" cy="55" r="22" fill="#e8e3fa" /><circle cx="50" cy="55" r="16" fill="#1d2440" /><circle cx="50" cy="55" r="9" fill="#4d8dff" /><circle cx="45" cy="50" r="4" fill="#fff" /><circle cx="78" cy="36" r="3.5" fill="#ffd25c" /></> },
	{ name: "Art & crafts", bg: "#fff2c9", art: <><path d="M46 20C24 20 10 36 10 54s16 32 34 30c12-1 2-14 14-18s26 2 26-14c0-18-16-32-38-32z" fill="#d99a52" /><circle cx="28" cy="46" r="7" fill="#e5446d" /><circle cx="48" cy="35" r="7" fill="#4d8dff" /><circle cx="28" cy="67" r="7" fill="#1f9d6a" /><path d="M58 58l26-44" stroke="#2b1a40" strokeWidth="6" strokeLinecap="round" /><path d="M58 58q-12 4-12 18 14 0 17-14z" fill="#8a4fc7" /></> },
];

type Props = {
	selected: string[];
	onChange: (next: string[]) => void;
	onBack: () => void;
	onNext: () => void;
};

function BusinessStep({ selected, onChange, onBack, onNext }: Props) {
	const toggle = (name: string) =>
		onChange(selected.includes(name) ? selected.filter((n) => n !== name) : [...selected, name]);

	return (
		<section className="absolute inset-0 flex flex-col bg-white text-[#111]">
			<header className="px-3 pt-[max(1rem,env(safe-area-inset-top))]">
				<button type="button" onClick={onBack} aria-label="Back" className="h-10 w-10 border-0 bg-transparent text-2xl">←</button>
				<h1 className="m-0 mt-1 text-center text-[24px] font-bold leading-tight">What do you sell?</h1>
				<p className="m-0 mt-1 mb-3 text-center text-[13px] text-[#666]">Pick all that apply</p>
			</header>

			<div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
				<div className="grid grid-cols-3 gap-x-2 gap-y-3">
					{BUSINESSES.map(({ name, bg, art }) => {
						const on = selected.includes(name);
						return (
							<button key={name} type="button" aria-pressed={on} onClick={() => toggle(name)} className="border-0 bg-transparent p-0 text-center">
								<span className={`relative block aspect-square overflow-hidden rounded-2xl border-[3px] ${on ? "border-[#111]" : "border-transparent"}`} style={{ background: bg }}>
									<svg viewBox="0 0 100 100" className="h-full w-full p-1.5" fill="none" aria-hidden="true">
<ellipse cx="50" cy="90" rx="34" ry="4" fill="#000" opacity=".08" />
{art}
</svg>
									{on && <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-[#111] text-[13px] text-white">✓</span>}
								</span>
								<span className="mt-1 block text-[12px] font-semibold leading-tight">{name}</span>
							</button>
						);
					})}
				</div>
			</div>

			<div className="px-6 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
				<button type="button" onClick={onNext} disabled={selected.length === 0} className="h-12 w-full rounded-full border-0 bg-[#5420A8] text-[16px] font-bold text-white disabled:bg-[#e9e9e9] disabled:text-[#767676]">
					{selected.length === 0 ? "Choose at least one" : "Next"}
				</button>
			</div>
		</section>
	);
}

/* ---------- Welcome slides ---------- */
// Photos go in /public/onboarding/
const slides = [
	{ image: "/onboarding/seller-1.jpg", fallback: "from-[#3b1580] to-[#7c3aed]", eyebrow: "Open your shop", title: "Turn your products into a live storefront", copy: "Create your seller account, showcase what you sell, and reach buyers across Koombo." },
	{ image: "/onboarding/seller-2.jpg", fallback: "from-[#24133F] to-[#5420A8]", eyebrow: "Get discovered", title: "Share your shop everywhere", copy: "Publish listings and use one direct link to connect buyers with your store." },
	{ image: "/onboarding/seller-3.jpg", fallback: "from-[#5420A8] to-[#a855f7]", eyebrow: "Grow with Koombo", title: "Manage sales and buyers together", copy: "Track listings, orders and conversations from one beautifully simple web app." },
];

function WelcomeSlides({ onDone }: { onDone: () => void }) {
	const [index, setIndex] = useState(0);
	const touchStart = useRef<number | null>(null);
	const last = index === slides.length - 1;
	const slide = slides[index];
	const go = (next: number) => setIndex(Math.max(0, Math.min(slides.length - 1, next)));

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "ArrowRight") setIndex((c) => Math.min(slides.length - 1, c + 1));
			if (event.key === "ArrowLeft") setIndex((c) => Math.max(0, c - 1));
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);

	return (
		<div
			className="absolute inset-0 flex flex-col overflow-hidden bg-[#24133F] text-[#24133F]"
			onTouchStart={(e) => {
				touchStart.current = e.touches[0]?.clientX ?? null;
			}}
			onTouchEnd={(e) => {
				if (touchStart.current == null) return;
				const dx = (e.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current;
				if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
				touchStart.current = null;
			}}
		>
			<div className="absolute inset-x-0 top-0 h-[68%]">
				{slides.map((s, i) => (
					<div key={s.image} className={`absolute inset-0 bg-gradient-to-br ${s.fallback} transition-opacity duration-700 ease-out ${i === index ? "opacity-100" : "opacity-0"}`}>
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img
							src={s.image}
							alt=""
							draggable={false}
							className={`h-full w-full object-cover transition-transform duration-[6000ms] ease-out ${i === index ? "scale-110" : "scale-100"}`}
							onError={(e) => {
								e.currentTarget.style.display = "none";
							}}
						/>
					</div>
				))}
				<div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/25" />
			</div>

			<header className="relative z-10 flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
				<Link href="/" className="flex items-center gap-2 no-underline">
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img src="/logo1.png" alt="Koombo" className="h-9 w-auto rounded-lg bg-white px-2 py-1 shadow-lg" />
					<small className="text-[8px] font-black tracking-[.2em] text-[#F1C75B]">SELLER</small>
				</Link>
				{!last && (
					<Link href="/seller/signin" className="rounded-full bg-white/20 px-4 py-2 text-sm font-bold text-white no-underline backdrop-blur-md">
						Skip
					</Link>
				)}
			</header>

			<div className="flex-1" />

			<div className="relative z-10 px-5 pb-4">
				<span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1.5 text-xs font-extrabold text-white backdrop-blur-md">
					<span className="h-1.5 w-1.5 rounded-full bg-[#F1C75B]" />
					Step {index + 1} of {slides.length}
				</span>
			</div>

			<section className="relative z-10 rounded-t-[36px] bg-white px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_-20px_60px_rgba(0,0,0,.25)]">
				<div className="mx-auto mb-5 h-1 w-10 rounded-full bg-[#e6e0ee]" />

				<div key={slide.title} className="min-h-[190px] animate-[sellerUp_.5s_ease-out_both]">
					<span className="text-[11px] font-black uppercase tracking-[.16em] text-[#5420A8]">{slide.eyebrow}</span>
					<h1 className="mt-2 text-[30px] font-extrabold leading-[1.1] tracking-[-.03em]">{slide.title}</h1>
					<p className="mt-3 text-[15px] leading-6 text-[#6f6878]">{slide.copy}</p>
				</div>

				<div className="mt-5 flex items-center justify-between gap-4">
					<div className="flex gap-2" role="progressbar" aria-valuemin={1} aria-valuemax={slides.length} aria-valuenow={index + 1}>
						{slides.map((item, i) => (
							<button
								key={item.title}
								type="button"
								aria-label={`Screen ${i + 1}`}
								onClick={() => go(i)}
								className={`h-2 rounded-full border-0 p-0 transition-all duration-300 ${i === index ? "w-7 bg-[#5420A8]" : "w-2 bg-[#d9d2e4]"}`}
							/>
						))}
					</div>
					{index > 0 && (
						<button type="button" onClick={() => go(index - 1)} className="text-sm font-extrabold text-[#716979]">
							Back
						</button>
					)}
				</div>

				<div className="mt-5">
					<button
						type="button"
						onClick={() => (last ? onDone() : go(index + 1))}
						className={`h-14 w-full rounded-full border-0 text-base font-extrabold active:scale-[.98] ${
							last ? "bg-[#F1C75B] text-[#24133F] shadow-[0_12px_28px_rgba(241,199,91,.35)]" : "bg-[#5420A8] text-white shadow-[0_12px_28px_rgba(84,32,168,.28)]"
						}`}
					>
						{last ? "Get started" : "Next"} <span className="ml-2">→</span>
					</button>
					<Link href="/seller/signin" className="mt-3 block text-center text-sm font-bold text-[#5420A8] no-underline">
						Already a seller? Sign in
					</Link>
				</div>
			</section>
		</div>
	);
}

export default function SellerOnboardingPage() {
	const [index, setIndex] = useState(SPLASH);
	const [photoFailed, setPhotoFailed] = useState(false);
	const [businessTypes, setBusinessTypes] = useState<string[]>([]);
	const [location, setLocation] = useState("");
	const [otherTown, setOtherTown] = useState("");
	const router = useRouter();

	const canContinue = location === "Other Location" ? otherTown.trim().length > 1 : location !== "";

	useEffect(() => {
		const sellerId = localStorage.getItem("seller_id") || localStorage.getItem("sellerId");
		const token = localStorage.getItem("seller_token") || localStorage.getItem("token");
		if (sellerId && token) {
			router.replace(`/seller/dashboard/${encodeURIComponent(sellerId)}#seller_token=${encodeURIComponent(token)}`);
		}
	}, [router]);

	useEffect(() => {
		if (index !== SPLASH) return;
		const t = setTimeout(() => setIndex(WELCOME), 2800);
		return () => clearTimeout(t);
	}, [index]);

	const saveOnboarding = () => {
		try {
			localStorage.setItem(
				"seller_onboarding",
				JSON.stringify({
					businessType: businessTypes.join(", "),
					businessTypes,
					location: location === "Other Location" ? otherTown.trim() : location,
				}),
			);
		} catch {
			/* storage unavailable */
		}
	};

	const btn =
		"flex h-[52px] w-full items-center justify-center gap-2 rounded-full border-0 bg-[#5420A8] text-[16px] font-bold text-white no-underline active:scale-[.98]";

	return (
		<main className="grid h-[100dvh] w-full place-items-center bg-[#ece7f6] sm:p-6">
			<div className="relative h-full w-full max-w-[420px] overflow-hidden bg-white sm:h-[min(100%,800px)] sm:rounded-[32px] sm:shadow-[0_30px_80px_rgba(36,19,63,.25)]">
				{index === SPLASH && (
					<section className="kb-fade absolute inset-0 flex flex-col overflow-hidden bg-gradient-to-b from-[#5420A8] to-[#6d34c9] text-white">
						<div className="px-8 pt-[max(3.5rem,env(safe-area-inset-top))] text-center">
							<BagLogo className="kb-pop mx-auto h-[88px] w-[88px]" />
							<h1 className="m-0 mt-2 text-[44px] font-extrabold leading-none tracking-tight">Koombo</h1>
							<p className="m-0 mt-2 text-[13px] font-semibold text-white/90">Shop • Sell • Connect</p>
						</div>

						<div
							className="absolute inset-x-0 bottom-0 h-[62%]"
							style={{ WebkitMaskImage: "linear-gradient(to bottom, transparent 0, #000 22%)", maskImage: "linear-gradient(to bottom, transparent 0, #000 22%)" }}
						>
							{!photoFailed && (
								<Image src={SPLASH_IMAGE} alt="" fill priority sizes="420px" className="select-none object-cover object-top" onError={() => setPhotoFailed(true)} />
							)}
						</div>

						<span className="kb-float absolute left-5 top-[44%] grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#5420A8] shadow-lg">
							<CartIcon />
						</span>
						<span className="kb-float absolute right-6 top-[54%] grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#5420A8] shadow-lg [animation-delay:-2s]">
							<ShopHeartIcon />
						</span>

						<div className="absolute inset-x-0 bottom-0 h-[22%]">
							<svg viewBox="0 0 420 120" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
								<path d="M0 34C90 4 150 64 250 34S380 6 420 24V120H0z" fill="#fff" />
							</svg>
							<div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-1.5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
								<svg viewBox="0 0 24 24" className="kb-spin h-7 w-7 text-[#5420A8]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
									<path d="M12 3a9 9 0 1 0 9 9" />
								</svg>
								<span className="text-xs font-semibold text-[#6b6480]">Loading Koombo...</span>
							</div>
						</div>
					</section>
				)}

				{index === WELCOME && <WelcomeSlides onDone={() => setIndex(BUSINESS)} />}

				{index === BUSINESS && (
					<BusinessStep selected={businessTypes} onChange={setBusinessTypes} onBack={() => setIndex(WELCOME)} onNext={() => setIndex(LOCATION)} />
				)}

				{index === LOCATION && (
					<section className="kb-fade absolute inset-0 flex flex-col bg-white">
						<header className="px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
							<button type="button" onClick={() => setIndex(BUSINESS)} aria-label="Back" className="grid h-10 w-10 place-items-center border-0 bg-transparent text-2xl" style={{ color: INK }}>
								←
							</button>
						</header>

						<div className="min-h-0 flex-1 overflow-y-auto px-6 pt-1">
							<h1 className="m-0 text-[28px] font-extrabold leading-[1.15]" style={{ color: INK }}>
								Select your location
							</h1>
							<p className="mb-5 mt-3 text-[14px] leading-snug" style={{ color: MUTED }}>
								Let us know where you are so we can serve you better.
							</p>

							<div role="radiogroup" aria-label="Location" className="grid gap-2.5 pb-2">
								{LOCATIONS.map((loc) => {
									const on = location === loc;
									return (
										<button
											key={loc}
											type="button"
											role="radio"
											aria-checked={on}
											onClick={() => setLocation(loc)}
											className={`flex h-12 w-full items-center gap-3 rounded-xl border-[1.5px] px-4 text-left text-[14px] font-semibold ${on ? "border-[#5420A8] bg-[#faf7ff]" : "border-[#eee9f6] bg-white"}`}
											style={{ color: INK }}
										>
											<svg viewBox="0 0 24 24" className={`h-[18px] w-[18px] shrink-0 ${on ? "text-[#5420A8]" : "text-[#8b84a0]"}`} fill="currentColor" aria-hidden="true">
												<path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
											</svg>
											<span className="flex-1">{loc}</span>
											<Radio on={on} />
										</button>
									);
								})}

								{location === "Other Location" && (
									<input
										value={otherTown}
										onChange={(e) => setOtherTown(e.target.value)}
										placeholder="Enter your town or city"
										aria-label="Town or city"
										autoComplete="address-level2"
										className="h-12 w-full rounded-xl border-[1.5px] border-[#d9c9f5] bg-white px-4 text-[14px] outline-none focus:border-[#5420A8]"
										style={{ color: INK }}
									/>
								)}
							</div>
						</div>

						<div className="px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
							<Link
								href="/seller/setup"
								aria-disabled={!canContinue}
								onClick={(e) => {
									if (!canContinue) {
										e.preventDefault();
										return;
									}
									saveOnboarding();
								}}
								className={`${btn} ${canContinue ? "" : "pointer-events-none opacity-45"}`}
							>
								Get Started <span aria-hidden="true">→</span>
							</Link>
							<div className="mt-4">
								<Dots active={3} />
							</div>
							<Link href="/seller/signin" className="mt-3 block text-center text-[13px] font-semibold no-underline" style={{ color: MUTED }}>
								Already a seller? <span style={{ color: P }}>Sign in</span>
							</Link>
						</div>
					</section>
				)}
			</div>

			<style>{`
				@keyframes sellerUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
				.kb-fade{animation:kb-fade .45s ease both}
				@keyframes kb-fade{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
				.kb-pop{animation:kb-pop .7s cubic-bezier(.2,1.3,.3,1) both}
				@keyframes kb-pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
				.kb-spin{animation:kb-spin 1s linear infinite}
				@keyframes kb-spin{to{transform:rotate(360deg)}}
				.kb-float{animation:kb-float 4s ease-in-out infinite}
				@keyframes kb-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
				@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
			`}</style>
		</main>
	);
}