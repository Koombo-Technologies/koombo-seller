"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import { BookOpen, Camera, Palette, Printer, Scissors, Shirt, ShoppingBag, ShoppingBasket, Smartphone, Sofa, UtensilsCrossed, Wrench, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";


/**
 * Koombo seller onboarding: 0 Splash, 1 Welcome, 2 What you sell, 3 Location
 * Saves { businessType, businessTypes, location } to localStorage "seller_onboarding".
 */

const P = "#5B21B6";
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

function Radio({ on }: { on: boolean }) {
	return (
		<span className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border-2 ${on ? "border-[#5B21B6]" : "border-[#d3cbe0]"}`} aria-hidden="true">
			<span className={`h-2 w-2 rounded-full bg-[#5B21B6] ${on ? "scale-100" : "scale-0"}`} />
		</span>
	);
}

function Dots({ active }: { active: number }) {
	return (
		<div className="flex justify-center gap-2" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={active}>
			{[1, 2, 3].map((n) => (
				<span key={n} className={`h-1.5 w-1.5 rounded-full ${n === active ? "bg-[#5B21B6]" : "bg-[#ddd5ea]"}`} />
			))}
		</div>
	);
}

/* ---------- Pinterest-style business picker ---------- */
const BUSINESSES: { name: string; Icon: LucideIcon }[] = [
	{ name: "Fashion", Icon: Shirt },
	{ name: "Food & drinks", Icon: UtensilsCrossed },
	{ name: "Phones & gadgets", Icon: Smartphone },
	{ name: "Beauty & hair", Icon: Scissors },
	{ name: "Shoes & bags", Icon: ShoppingBag },
	{ name: "Books & stationery", Icon: BookOpen },
	{ name: "Groceries", Icon: ShoppingBasket },
	{ name: "Home & furniture", Icon: Sofa },
	{ name: "Repairs", Icon: Wrench },
	{ name: "Design & printing", Icon: Printer },
	{ name: "Photography", Icon: Camera },
	{ name: "Art & crafts", Icon: Palette },
];

type Props = {
	selected: string[];
	onChange: (next: string[]) => void;
	onBack: () => void;
	onNext: () => void;
};

function WelcomeArt() {
	const skin = "#8a5233";
	return (
		<svg viewBox="0 0 320 360" className="h-full w-full" fill="none" aria-hidden="true">
			<path d="M40 200c-20-70 30-150 120-160s140 40 130 120-40 150-130 160S60 270 40 200z" fill="#f3edfc" />
			<g stroke="#5B21B6" strokeWidth="3" strokeLinecap="round"><path d="M250 40v14M243 47h14M286 70l8 8M294 70l-8 8" /></g>
			<rect x="26" y="118" width="124" height="150" fill="#fff" stroke="#e4d9f7" strokeWidth="2" />
			<rect x="36" y="168" width="104" height="70" rx="4" fill="#f3edfc" />
			<path d="M20 118 32 72h108l12 46z" fill="#fff" stroke="#e4d9f7" strokeWidth="2" />
			{[0, 1, 2, 3, 4].map((i) => (
				<path key={i} d={`M${32 + i * 22} 72h11l-${1 + i * 0.4} 46h-11z`} fill={i % 2 === 0 ? "#5B21B6" : "#fff"} />
			))}
			<path d="M20 118c0 8 7 12 14 12s14-4 14-12c0 8 7 12 14 12s14-4 14-12c0 8 7 12 14 12s14-4 14-12c0 8 7 12 14 12s14-4 14-12c0 8 7 12 14 12s14-4 14-12c0 8 7 12 14 12" stroke="#5B21B6" strokeWidth="6" strokeLinecap="round" />
			<rect x="48" y="182" width="40" height="40" rx="10" fill="#fff" stroke="#e4d9f7" strokeWidth="2" />
			<g transform="translate(55 189) scale(1.1)" stroke="#5B21B6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
				<path d="M3 4h2.5l2.2 10.5h9.6L19.5 8H7" /><circle cx="9" cy="19" r="1.4" fill="#5B21B6" /><circle cx="16.5" cy="19" r="1.4" fill="#5B21B6" />
			</g>
			<rect x="96" y="182" width="34" height="46" rx="4" fill="#d9c9f5" />
			<ellipse cx="160" cy="318" rx="120" ry="12" fill="#5B21B6" fillOpacity=".12" />
			<path d="M122 250h40l4 66h-48z" fill="#0e9aa7" /><path d="M134 250v-8a6 6 0 0 1 12 0v8" stroke="#0b7a85" strokeWidth="3" />
			<path d="M92 270h40l4 46H88z" fill="#c4a5f5" /><path d="M104 270v-7a6 6 0 0 1 12 0v7" stroke="#5B21B6" strokeWidth="3" />
			<path d="M190 248h18l-2 66h-16zM212 248h18l4 66h-16z" fill="#2b1a40" />
			<path d="M184 314h24v8h-28zM224 314h24v8h-28z" fill="#fff" stroke="#e4d9f7" strokeWidth="2" />
			<path d="M186 160c0-12 10-18 26-18s26 6 26 18l6 92H180z" fill="#5B21B6" />
			<path d="M188 170l-30 62 12 6 30-56z" fill={skin} />
			<path d="M236 168l22 22-10 18-30-26z" fill={skin} />
			<path d="M248 192l10-40" stroke={skin} strokeWidth="14" strokeLinecap="round" />
			<rect x="246" y="116" width="24" height="42" rx="5" fill="#fff" stroke="#24133F" strokeWidth="3" transform="rotate(14 258 137)" />
			<rect x="251" y="124" width="14" height="22" rx="2" fill="#c4a5f5" transform="rotate(14 258 137)" />
			<rect x="205" y="132" width="14" height="16" rx="4" fill={skin} />
			<circle cx="212" cy="112" r="24" fill="#2b1a12" /><circle cx="212" cy="116" r="19" fill={skin} />
			<path d="M203 120c3 4 15 4 18 0" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
			<circle cx="206" cy="113" r="1.6" fill="#2b1a12" /><circle cx="218" cy="113" r="1.6" fill="#2b1a12" />
		</svg>
	);
}

function Logo({ className = "" }: { className?: string }) {
	// eslint-disable-next-line @next/next/no-img-element
	return <img src="/logo.png" alt="Koombo" className={`h-9 w-auto object-contain ${className}`} />;
}

// "Online Shopping" by Poritos Roy, LottieFiles (free, Lottie Simple License)
const LOTTIE_SRC = "https://assets-v2.lottiefiles.com/a/a10d96de-d548-11ee-8a2b-0bea5eca42ae/iahpwxOcO3.lottie";

function WelcomeLottie() {
	const [failed, setFailed] = useState(false);
	if (failed) return <div className="kb-float h-full w-full"><WelcomeArt /></div>;
	return (
		<DotLottieReact
			src={LOTTIE_SRC}
			loop
			autoplay
			className="h-full w-full"
			dotLottieRefCallback={(d) => d?.addEventListener("loadError", () => setFailed(true))}
		/>
	);
}

function BusinessStep({ selected, onChange, onBack, onNext }: Props) {
	const toggle = (name: string) =>
		onChange(selected.includes(name) ? selected.filter((n) => n !== name) : [...selected, name]);

	return (
		<section className="kb-fade absolute inset-0 flex flex-col bg-white">
			<header className="relative flex items-center justify-between px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
				<button type="button" onClick={onBack} aria-label="Back" className="grid h-10 w-10 place-items-center border-0 bg-transparent text-2xl" style={{ color: INK }}>←</button>
				<Logo className="mr-2" />
			</header>
			<div className="relative min-h-0 flex-1 overflow-y-auto px-6 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
				<h1 className="m-0 max-w-[300px] text-[28px] font-extrabold leading-[1.15]" style={{ color: INK }}>What type of business are you?</h1>
				<p className="mb-5 mt-3 text-[14px]" style={{ color: MUTED }}>Select all that describe what you sell.</p>
				<div className="grid grid-cols-3 gap-2 pb-3">
					{BUSINESSES.map(({ name, Icon }) => {
						const on = selected.includes(name);
						return (
							<button
								key={name}
								type="button"
								aria-pressed={on}
								onClick={() => toggle(name)}
								className={`relative flex aspect-[5/4] flex-col justify-between rounded-2xl border-[1.5px] p-2.5 text-left transition-all duration-200 active:scale-95 ${
									on ? "border-[#5B21B6] bg-[#5B21B6] shadow-[0_8px_18px_rgba(91,33,182,.28)]" : "border-[#eee9f6] bg-[#f8f6fc]"
								}`}
							>
								<span className={`grid h-8 w-8 place-items-center rounded-full ${on ? "bg-white/20 text-white" : "bg-white text-[#5B21B6] shadow-sm"}`}>
									<Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
								</span>
								<span className={`text-[12px] font-bold leading-tight ${on ? "text-white" : "text-[#1f1235]"}`}>{name}</span>
								{on && <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-white text-[11px] font-black text-[#5B21B6]">✓</span>}
							</button>
						);
					})}
				</div>
			</div>
			<div className="relative px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
				<button type="button" onClick={onNext} disabled={selected.length === 0} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full border-0 bg-[#5B21B6] text-[16px] font-bold text-white shadow-[0_10px_22px_rgba(91,33,182,.32)] active:scale-[.98] disabled:opacity-45">
					Next <span aria-hidden="true">→</span>
				</button>
				<div className="mt-4"><Dots active={2} /></div>
			</div>
		</section>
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
		"flex h-[52px] w-full items-center justify-center gap-2 rounded-full border-0 bg-[#5B21B6] text-[16px] font-bold text-white no-underline shadow-[0_10px_22px_rgba(91,33,182,.32)] active:scale-[.98] disabled:opacity-45";

	return (
		<main className="grid h-[100dvh] w-full place-items-center bg-[#ece7f6] sm:p-6">
			<div className="relative h-full w-full max-w-[420px] overflow-hidden bg-white sm:h-[min(100%,800px)] sm:rounded-[32px] sm:shadow-[0_30px_80px_rgba(36,19,63,.25)]">
				{index === SPLASH && (
					<section className="kb-fade absolute inset-0 flex flex-col overflow-hidden bg-gradient-to-b from-[#5B21B6] to-[#7c3aed] text-white">
						<div className="px-8 pt-[max(3.5rem,env(safe-area-inset-top))] text-center">
							<span className="kb-pop mx-auto grid h-[72px] w-[72px] place-items-center rounded-[20px] bg-white shadow-[0_12px_30px_rgba(0,0,0,.25)]"><img src="/logo.png" alt="Koombo" className="h-[44px] w-[44px] object-contain" /></span>
							<h1 className="m-0 mt-2 text-[44px] font-extrabold leading-none tracking-tight">Koombo</h1>
							<span className="mt-2 inline-block rounded-full bg-white/20 px-3 py-1 text-[11px] font-extrabold tracking-[.2em] text-white">SELLER</span>
							<p className="m-0 mt-2 text-[13px] font-semibold text-white/90">Social commerce for sellers</p>
						</div>

						<div
							className="absolute inset-x-0 bottom-0 h-[62%]"
							style={{ WebkitMaskImage: "linear-gradient(to bottom, transparent 0, #000 22%)", maskImage: "linear-gradient(to bottom, transparent 0, #000 22%)" }}
						>
							{!photoFailed && (
								<Image src={SPLASH_IMAGE} alt="" fill priority sizes="420px" className="select-none object-cover object-top" onError={() => setPhotoFailed(true)} />
							)}
						</div>

						<span className="kb-float absolute left-5 top-[44%] grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#5B21B6] shadow-lg">
							<CartIcon />
						</span>
						<span className="kb-float absolute right-6 top-[54%] grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#5B21B6] shadow-lg [animation-delay:-2s]">
							<ShopHeartIcon />
						</span>

						<div className="absolute inset-x-0 bottom-0 h-[22%]">
							<svg viewBox="0 0 420 120" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
								<path d="M0 34C90 4 150 64 250 34S380 6 420 24V120H0z" fill="#fff" />
							</svg>
							<div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-1.5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
								<svg viewBox="0 0 24 24" className="kb-spin h-7 w-7 text-[#5B21B6]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
									<path d="M12 3a9 9 0 1 0 9 9" />
								</svg>
								<span className="text-xs font-semibold text-[#6b6480]">Loading Koombo Seller...</span>
							</div>
						</div>
					</section>
				)}

				{index === WELCOME && (
					<section className="kb-fade absolute inset-0 flex flex-col bg-white">
						<header className="flex items-center justify-between px-6 pt-[max(1.25rem,env(safe-area-inset-top))]">
							<Logo />
							<Link href="/seller/signin" className="text-sm font-semibold text-[#5B21B6] no-underline">Skip ›</Link>
						</header>
						<div className="mx-auto min-h-0 w-full max-w-[340px] flex-1 px-4 pt-2"><WelcomeLottie /></div>
						<div className="px-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 text-center">
							<h2 className="m-0 text-[28px] font-extrabold leading-tight" style={{ color: INK }}>Welcome to<br /><span style={{ color: P }}>Koombo Seller</span></h2>
							<p className="mx-auto mb-6 mt-2 max-w-[280px] text-[15px] leading-snug" style={{ color: MUTED }}>Post, share and sell to buyers right where they scroll and chat.</p>
							<button type="button" className={btn} onClick={() => setIndex(BUSINESS)}>Next <span aria-hidden="true">→</span></button>
							<div className="mt-4"><Dots active={1} /></div>
						</div>
					</section>
				)}

				{index === BUSINESS && (
					<BusinessStep selected={businessTypes} onChange={setBusinessTypes} onBack={() => setIndex(WELCOME)} onNext={() => setIndex(LOCATION)} />
				)}

				{index === LOCATION && (
					<section className="kb-fade absolute inset-0 flex flex-col bg-white">
						<header className="relative flex items-center justify-between px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
							<button type="button" onClick={() => setIndex(BUSINESS)} aria-label="Back" className="grid h-10 w-10 place-items-center border-0 bg-transparent text-2xl" style={{ color: INK }}>
								←
							</button>
						<Logo className="mr-2" />
						</header>

						<div className="relative min-h-0 flex-1 overflow-y-auto px-6 pt-1">
							<h1 className="m-0 text-[28px] font-extrabold leading-[1.15]" style={{ color: INK }}>
								Select Your Location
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
											className={`flex h-12 w-full items-center gap-3 rounded-xl border-[1.5px] px-4 text-left text-[14px] font-semibold ${on ? "border-[#5B21B6] bg-[#f7f2ff]" : "border-[#eee9f6] bg-white"}`}
											style={{ color: INK }}
										>
											<svg viewBox="0 0 24 24" className={`h-[18px] w-[18px] shrink-0 ${on ? "text-[#5B21B6]" : "text-[#8b84a0]"}`} fill="currentColor" aria-hidden="true">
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
										className="h-12 w-full rounded-xl border-[1.5px] border-[#d9c9f5] bg-white px-4 text-[14px] outline-none focus:border-[#5B21B6]"
										style={{ color: INK }}
									/>
								)}
							</div>
						</div>

						<div className="relative px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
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