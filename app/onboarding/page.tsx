"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

// Use image assets shipped with this app; no separate public/images folder exists.
const onboardingImages: Record<string, string> = {
	fashion: "/5.jpg",
	"market-woman": "/12.jpg",
	electronics: "/13.jpg",
	phones: "/13.jpg",
	banku: "/12.jpg",
	cars: "/shop.jpg",
	groceries: "/7.jpg",
	beauty: "/1.jpeg",
	books: "/only.jpg",
	home: "/112.jpg",
	sports: "/77.jpg",
	baby: "/shop.jpg",
	toys: "/5.jpg",
	health: "/1.jpeg",
	art: "/112.jpg",
	music: "/13.jpg",
	pets: "/shop.jpg",
	industrial: "/13.jpg",
	others: "/shop.jpg",
};
const img = (file: string) => onboardingImages[file] || "/shop.jpg";

const locations = ["Sunyani", "Kumasi", "Accra", "Takoradi", "Cape Coast", "Tamale", "Other"];

const slides = [
	{
		eyebrow: "WELCOME TO KOOMBO",
		title: "Your products deserve to be discovered.",
		description:
			"Build your online storefront, showcase your products and connect with customers looking for what you sell.",
	},
	{
		eyebrow: "YOUR BUSINESS, YOUR WAY",
		title: "Everything you sell. One place.",
		description:
			"Create listings, share your shop, connect with buyers and grow your business with Koombo.",
	},
];

const categories = [
	["Fashion", "Clothing, shoes, bags and accessories", "fashion"],
	["Electronics", "Gadgets, appliances and electronic devices", "electronics"],
	["Phones & Accessories", "Smartphones, cases and phone accessories", "phones"],
	["Food & Beverages", "Meals, drinks, snacks and local dishes", "banku"],
	["Groceries & Supermarket", "Foodstuffs, household supplies and groceries", "groceries"],
	["Beauty & Personal Care", "Skincare, makeup, hair and beauty products", "beauty"],
	["Books & Stationery", "Books, novels, pens and school supplies", "books"],
	["Home & Furniture", "Furniture, decorations and home essentials", "home"],
	["Sports & Fitness", "Sportswear, gym equipment and accessories", "sports"],
	["Cars & Automotive", "Cars, vehicle parts and accessories", "cars"],
	["Baby & Kids", "Baby products, children's clothing and toys", "baby"],
	["Toys & Games", "Gaming consoles, PS4 controllers, toys and board games", "toys"],
	["Health & Wellness", "Wellness products and health essentials", "health"],
	["Art & Crafts", "Handmade products, artwork and creative pieces", "art"],
	["Music & Instruments", "Musical instruments and audio equipment", "music"],
	["Pet Supplies", "Pet food, accessories and animal essentials", "pets"],
	["Industrial & Business", "Business equipment, tools and supplies", "industrial"],
	["Others", "Something different? Your business belongs here.", "others"],
].map(([name, description, file]) => ({ name, description, file }));

const intro = [
	[
		[["fashion", "Fashion"], ["market-woman", "African market business"]],
		[["electronics", "Technology"], ["banku", "Banku & Okro Soup"]],
		[["phones", "Smart devices"], ["cars", "Cars & automotive"]],
	],
	[
		[["books", "Books & learning"], ["sports", "Sports"]],
		[["market-woman", "Market entrepreneurs"], ["fashion", "Fashion"]],
		[["phones", "Electronics"], ["toys", "Gaming consoles"]],
	],
];

// Aspect ratios (not fixed heights) keep cards in proportion on every screen.
const shapes = [
	["aspect-[3/4]", "aspect-[4/5]"],
	["aspect-[4/5]", "aspect-[2/3]"],
	["aspect-[2/3]", "aspect-[3/4]"],
];

const motions = [
	"animate-[columnUp_25s_linear_infinite]",
	"animate-[columnDown_30s_linear_infinite]",
	"animate-[columnUp_27s_linear_infinite]",
];

const badge =
	"inline-flex items-center gap-2 rounded-full bg-[#eee7f8] px-4 py-2 text-[10px] font-black tracking-[.16em] text-[#5420A8] sm:text-xs";
const heading = "text-3xl font-black leading-[1.08] tracking-[-.05em] sm:text-5xl lg:text-6xl";
const primary =
	"flex items-center justify-center gap-2 rounded-2xl bg-[#5420A8] px-5 py-4 font-extrabold text-white shadow-lg transition hover:bg-[#421582] disabled:cursor-not-allowed disabled:opacity-40 sm:px-8";
const secondary = "rounded-2xl border border-[#e6e0e9] bg-white px-4 py-4 font-bold sm:px-6";

// Photo drawn inside an SVG. "slice" crops to fill without stretching.
function SvgPhoto({ src }: { src: string }) {
	return (
		<svg className="absolute inset-0 h-full w-full" aria-hidden="true">
			<rect width="100%" height="100%" fill="#d9ccea" />
			<image href={src} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
		</svg>
	);
}

function KoomboLogo({ className = "h-11 w-11" }: { className?: string }) {
	return <img src="/logo.png" alt="Koombo logo" className={`${className} shrink-0 object-contain`} />;
}

function PinterestVisual({ slide }: { slide: number }) {
	return (
		<div className="mx-auto flex w-full max-w-[540px] flex-col gap-3">
		<div className="relative h-[clamp(260px,45svh,420px)] overflow-hidden rounded-3xl bg-[#f0eaf5] sm:h-[480px] lg:h-[560px]">
			<div className="grid grid-cols-3 items-start gap-2 px-2 sm:gap-3 sm:px-3">
				{intro[slide].map((column, c) => (
					<div key={c} className={motions[c]}>
						{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
							const [file, label] = column[i % 2];
							return (
								<div key={i} className={`relative mb-2 overflow-hidden rounded-2xl sm:mb-3 ${shapes[c][i % 2]}`}>
									<SvgPhoto src={img(file)} />
									<div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 pt-8 sm:p-3 sm:pt-10">
										<p className="text-[11px] font-bold leading-tight text-white sm:text-sm">{label}</p>
									</div>
								</div>
							);
						})}
					</div>
				))}
			</div>

		</div>

			<div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl bg-[#0F7C8C] px-4 py-3 text-center text-white">
				<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white">
					<KoomboLogo className="h-8 w-8" />
				</span>
				<p className="text-lg font-black">Koombo</p>
				<p className="text-xs font-bold tracking-widest sm:text-sm">SELL. SHARE. GROW.</p>
			</div>
		</div>
	);
}

// Line drawings for each category
const categoryArt: Record<string, string> = {
	fashion: "M17 8l-11 7 5 8 5-3v20h16V20l5 3 5-8-11-7c-2 6-12 6-14 0z",
	electronics: "M8 10h32v22H8zM4 38h40M19 32l-2 6M29 32l2 6",
	phones: "M15 5h18a3 3 0 0 1 3 3v32a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM21 37h6",
	banku: "M6 24h36a18 16 0 0 1-36 0zM16 17c-3-4 3-5 0-9M24 17c-3-4 3-5 0-9M32 17c-3-4 3-5 0-9",
	groceries: "M4 8h7l5 24h22l5-17H13M19 40h.1M35 40h.1",
	beauty: "M17 22h14v20H17zM20 22v-7h8v7M20 15V6l8 5v4",
	books: "M24 12C18 7 10 7 5 9v30c5-2 13-2 19 3 6-5 14-5 19-3V9c-5-2-13-2-19 3zM24 12v30",
	home: "M8 23v-9h32v9M4 23h8v8h24v-8h8v15H4zM9 38v5M39 38v5",
	sports: "M6 18v12M13 12v24M35 12v24M42 18v12M13 24h22",
	cars: "M6 34V24l6-12h24l6 12v10zM6 24h36M12 34v6M36 34v6M13 29h3M32 29h3",
	baby: "M19 18h10v22a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4zM17 12h14v6H17zM21 12c0-10 6-10 6 0M19 27h5M19 33h5",
	toys: "M14 14h20c8 0 12 22 6 23-4 1-7-7-10-7H18c-3 0-6 8-10 7-6-1-2-23 6-23zM14 20v8M10 24h8M32 22h.1M37 26h.1",
	health: "M24 42S5 31 5 17c0-11 14-14 19-4 5-10 19-7 19 4 0 14-19 25-19 25zM24 18v12M18 24h12",
	art: "M24 6C12 6 5 14 5 24s9 18 19 18c6 0 2-8 7-10s12 2 12-8c0-11-8-18-19-18zM15 20h.1M24 15h.1M33 20h.1M15 31h.1",
	music: "M18 36V10l22-4v26M18 18l22-4M18 36a6 5 0 1 1-12 0 6 5 0 1 1 12 0M40 32a6 5 0 1 1-12 0 6 5 0 1 1 12 0",
	pets: "M24 24c-7 0-14 10-11 15s7 1 11 1 8 4 11-1-4-15-11-15zM9 22h.1M17 11h.1M31 11h.1M39 22h.1",
	industrial: "M5 42V20l12 8v-8l12 8V8h10l4 34zM12 35h4M23 35h4",
	others: "M6 10h15v15H6zM35 9l8 16H27zM13.5 30a7 7 0 1 0 .1 0M35 30v14M28 37h14",
};

function CategoryCard({
	category,
	selected,
	onClick,
}: {
	category: (typeof categories)[number];
	selected: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			aria-pressed={selected}
			title={category.description}
			className="group min-w-0 rounded-2xl text-center outline-offset-2 focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#9B65E8]"
		>
			<span
				className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl text-[#5420A8] transition group-active:scale-95 ${
					selected ? "bg-[#fff4e9] ring-[3px] ring-[#F97316]" : "bg-[#eee7f8] group-hover:bg-[#e4d8f5]"
				}`}
			>
				<svg viewBox="0 0 48 48" className="h-1/2 w-1/2" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
					<path d={categoryArt[category.file]} />
				</svg>
				{selected && (
					<svg viewBox="0 0 24 24" className="absolute right-1.5 top-1.5 h-6 w-6" aria-hidden="true">
						<circle cx="12" cy="12" r="11" fill="#F97316" />
						<path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="white" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
					</svg>
				)}
			</span>
			<span className={`mt-1.5 block break-words text-[11px] font-bold leading-tight sm:text-xs ${selected ? "text-[#5420A8]" : ""}`}>
				{category.name}
			</span>
		</button>
	);
}

// Line drawings for each city
const cityArt: Record<string, string> = {
	Sunyani: "M24 42V28M24 30l-6-5M24 33l6-5M14 28a8 8 0 0 1 1-15 10 10 0 0 1 18 0 8 8 0 0 1 1 15c-4 3-16 3-20 0zM10 42h28",
	Kumasi: "M8 20l4-10h24l4 10zM8 20c0 5 8 5 8 0 0 5 8 5 8 0 0 5 8 5 8 0 0 5 8 5 8 0M12 24v18M36 24v18M12 33h24M6 42h36",
	Accra: "M8 42V16h32v26M16 42V29a8 8 0 0 1 16 0v13M6 16h36M24 3l2 5h5l-4 3 1.5 5-4.500-3-4.500 3 1.500-5-4-3h5zM4 42h40",
	Takoradi: "M8 30h32l-5 9H13zM14 30v-8h14v8M19 22v-7h6v7M33 30V12l8 6h-8M4 43c4-3 6 3 10 0s6 3 10 0 6 3 10 0 6 3 10 0",
	"Cape Coast": "M6 40V20h5v4h4v-4h5v8h8v-8h5v4h4v-4h5v20zM20 40v-6a4 4 0 0 1 8 0v6M24 20V8l8 3-8 3M4 40h40",
	Tamale: "M6 24L18 10l12 14zM10 24v16h16V24M15 40v-8h6v8M28 30l8-9 8 9M31 30v10h10V30M4 40h40",
	Other: "M24 43S11 30 11 19a13 13 0 0 1 26 0c0 11-13 24-13 24zM24 24a5 5 0 1 0 0-10 5 5 0 0 0 0 10z",
};

function CityIcon({ city, className = "h-10 w-10" }: { city: string; className?: string }) {
	return (
		<svg viewBox="0 0 48 48" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<path d={cityArt[city] || cityArt.Other} />
		</svg>
	);
}

export default function SellerOnboardingPage() {
	const [step, setStep] = useState(0);
	const [direction, setDirection] = useState(1);
	const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
	const [selectedLocation, setSelectedLocation] = useState("");
	const [otherLocation, setOtherLocation] = useState("");
	const [loading, setLoading] = useState(false);

	const totalSteps = 5;
	const locationMissing = !selectedLocation || (selectedLocation === "Other" && !otherLocation.trim());

	const save = (key: string, value: string) => {
		try {
			localStorage.setItem(key, value);
		} catch {
			console.warn("Could not save onboarding information.");
		}
	};

	useEffect(() => {
		try {
			const parsed = JSON.parse(localStorage.getItem("koomboSellerCategories") || "[]");
			if (Array.isArray(parsed)) {
				// Remove categories that are no longer supported.
				setSelectedCategories(parsed.filter((name) => categories.some((c) => c.name === name)));
			}
			setSelectedLocation(localStorage.getItem("koomboSellerLocation") || "");
			setOtherLocation(localStorage.getItem("koomboSellerOtherLocation") || "");
		} catch {
			console.warn("Could not load saved onboarding information.");
		}
	}, []);

	const goToStep = (next: number) => {
		setDirection(next > step ? 1 : -1);
		setStep(Math.max(0, Math.min(totalSteps - 1, next)));
		window.scrollTo({ top: 0, behavior: "smooth" });
	};

	// Arrow keys only move between the intro slides, so no required step gets skipped
	useEffect(() => {
		const handleKey = (event: KeyboardEvent) => {
			if (event.key === "ArrowRight" && step < 2) goToStep(step + 1);
			if (event.key === "ArrowLeft" && step > 0 && step <= 2) goToStep(step - 1);
		};
		window.addEventListener("keydown", handleKey);
		return () => window.removeEventListener("keydown", handleKey);
	}, [step]);

	const toggleCategory = (name: string) => {
		const updated = selectedCategories.includes(name)
			? selectedCategories.filter((item) => item !== name)
			: [...selectedCategories, name];
		setSelectedCategories(updated);
		save("koomboSellerCategories", JSON.stringify(updated));
	};

	const continueToSetup = () => {
		if (selectedCategories.length === 0 || locationMissing) return;
		setLoading(true);
		save("koomboSellerCategories", JSON.stringify(selectedCategories));
		save("koomboSellerLocation", selectedLocation);
		save("koomboSellerOtherLocation", otherLocation);
		save("koomboSellerOnboardingCompleted", "true");
		window.location.href = "/seller/setup";
	};

	return (
		<main className="min-h-[100dvh] overflow-x-clip bg-[#faf8f5] text-[#24133F]">
			<header className="sticky top-0 z-40 border-b border-[#eee9e5] bg-[#faf8f5]/95 backdrop-blur-xl">
				<div className="mx-auto flex h-[76px] max-w-[1600px] items-center justify-between px-5 sm:px-8 lg:px-14 xl:px-20">
					<Link href="/" className="flex items-center gap-3 no-underline">
						<KoomboLogo />
						<div>
							<strong className="block text-xl font-black text-[#24133F]">Koombo</strong>
							<span className="text-[9px] font-black tracking-[.2em] text-[#5420A8]">SELLER</span>
						</div>
					</Link>
					<div className="flex items-center gap-5">
						<span className="hidden text-sm font-semibold text-[#8b8492] sm:block">
							Step {step + 1} of {totalSteps}
						</span>
						<Link href="/seller/signin" className="rounded-full px-5 py-2.5 text-sm font-bold text-[#716979] no-underline transition hover:bg-white">
							Skip
						</Link>
					</div>
				</div>
				<div className="h-[5px] w-full bg-[#eee9e5]">
					<div
						className="relative h-full overflow-hidden rounded-r-full bg-gradient-to-r from-[#5420A8] to-[#9B65E8] transition-all duration-700 ease-out"
						style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
					>
						<div className="absolute inset-0 animate-[progressShine_2s_linear_infinite] bg-gradient-to-r from-transparent via-white/40 to-transparent" />
					</div>
				</div>
			</header>

			<div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-8 lg:px-14 lg:py-12 xl:px-20">
				{step < 2 && (
					<section
						key={step}
						className={`grid items-center gap-8 lg:min-h-[650px] lg:grid-cols-2 lg:gap-16 ${
							direction === 1 ? "animate-[introEnter_.5s_ease_both]" : "animate-[introEnterReverse_.5s_ease_both]"
						}`}
					>
						<div className="order-2 lg:order-1">
							<div className={`${badge} mb-5`}>
								<span className="h-2 w-2 rounded-full bg-[#5420A8]" />
								{slides[step].eyebrow}
							</div>
							<h1 className="max-w-[650px] text-[34px] font-black leading-[1.05] tracking-[-.055em] sm:text-6xl lg:text-7xl xl:text-[82px]">
								{slides[step].title}
							</h1>
							<p className="mt-5 max-w-[510px] text-base leading-7 text-[#817987] sm:text-lg lg:text-xl">
								{slides[step].description}
							</p>
							<div className="mt-7 flex items-center gap-3">
								{slides.map((item, i) => (
									<button
										key={item.eyebrow}
										type="button"
										onClick={() => goToStep(i)}
										aria-label={`Go to slide ${i + 1}`}
										className={`h-2 rounded-full transition-all ${step === i ? "w-10 bg-[#5420A8]" : "w-2 bg-[#d8d0df]"}`}
									/>
								))}
							</div>
							<div className="mt-7 flex gap-3">
								{step > 0 && (
									<button type="button" onClick={() => goToStep(step - 1)} className={secondary}>
										Back
									</button>
								)}
								<button type="button" onClick={() => goToStep(step + 1)} className={`${primary} flex-1 sm:min-w-[190px] sm:flex-none`}>
									Continue <span className="text-xl">→</span>
								</button>
							</div>
						</div>
						<div className="order-1 min-w-0 lg:order-2">
							<PinterestVisual slide={step} />
						</div>
					</section>
				)}

				{step === 2 && (
					<section className="mx-auto max-w-[1200px] animate-[introEnter_.5s_ease_both]">
						<div className="mb-6 text-center sm:mb-8">
							<h1 className="text-3xl font-black tracking-[-.04em] sm:text-4xl">What do you sell?</h1>
							<p className="mx-auto mt-2 max-w-[420px] text-sm leading-6 text-[#817987]">
								Pick everything that fits your business. You can change this later.
							</p>
						</div>

						<div className="mx-auto grid max-w-[900px] grid-cols-[repeat(auto-fill,minmax(88px,1fr))] items-start gap-x-2.5 gap-y-4 px-1 pt-1 sm:grid-cols-[repeat(auto-fill,minmax(120px,1fr))] sm:gap-x-4">
							{categories.map((category) => (
								<CategoryCard
									key={category.name}
									category={category}
									selected={selectedCategories.includes(category.name)}
									onClick={() => toggleCategory(category.name)}
								/>
							))}
						</div>

						<div className="sticky bottom-0 z-20 mt-6 border-t border-[#eee9e5] bg-[#faf8f5]/95 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 backdrop-blur-xl">
							<div className="mx-auto flex max-w-[640px] items-center justify-between gap-3">
								<button type="button" onClick={() => goToStep(1)} className={secondary}>
									Back
								</button>
								<p aria-live="polite" className="text-xs font-bold text-[#5420A8] sm:text-sm">
									{selectedCategories.length} selected
								</p>
								<button type="button" disabled={selectedCategories.length === 0} onClick={() => goToStep(3)} className={primary}>
									Continue
								</button>
							</div>
						</div>
					</section>
				)}

				{step === 3 && (
					<section className="mx-auto grid max-w-[1100px] animate-[introEnter_.5s_ease_both] items-center gap-8 lg:grid-cols-[.9fr_1.1fr] lg:gap-12">
						<div>
							<div className={`${badge} mb-5`}>STEP 4 · YOUR LOCATION</div>
							<h1 className={heading}>Where is your business located?</h1>
							<p className="mt-5 max-w-[460px] text-base leading-8 text-[#817987]">
								Choose the city where you operate. This helps customers discover businesses and
								products available around them.
							</p>
							<div className="mt-8 flex items-center gap-3 rounded-3xl bg-[#eee7f8] p-5">
								<CityIcon city="Other" className="h-8 w-8 text-[#5420A8]" />
								<div>
									<p className="text-sm font-extrabold text-[#5420A8]">Reach nearby customers</p>
									<p className="mt-1 text-xs leading-5 text-[#817987]">
										Your location helps Koombo connect your business with local buyers.
									</p>
								</div>
							</div>
						</div>

						<div className="rounded-[30px] border border-[#eee9e5] bg-white p-4 shadow-[0_20px_60px_rgba(36,19,63,.05)] sm:p-8">
							<h2 className="mb-2 text-xl font-black">Select your city</h2>
							<p className="mb-6 text-sm text-[#817987]">Where do you currently operate?</p>
							<div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3">
								{locations.map((location) => {
									const active = selectedLocation === location;
									return (
										<button
											key={location}
											type="button"
											aria-pressed={active}
											onClick={() => {
												setSelectedLocation(location);
												save("koomboSellerLocation", location);
											}}
											className={`flex min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border-2 px-1 py-3 text-center transition-colors ${
												location === "Other" ? "col-span-3 sm:col-span-2" : ""
											} ${
												active ? "border-[#5420A8] bg-[#5420A8] text-white" : "border-[#eee9e5] bg-[#faf8f5] text-[#5420A8] hover:border-[#9B65E8]"
											}`}
										>
											<CityIcon city={location} />
											<span className={`text-xs font-bold sm:text-sm ${active ? "text-white" : "text-[#24133F]"}`}>
												{location}
											</span>
										</button>
									);
								})}
							</div>

							{selectedLocation === "Other" && (
								<div className="mt-5 animate-[introEnter_.3s_ease_both]">
									<label htmlFor="otherLocation" className="mb-2 block text-sm font-bold">
										Enter your location
									</label>
									<input
										id="otherLocation"
										type="text"
										value={otherLocation}
										onChange={(event) => {
											setOtherLocation(event.target.value);
											save("koomboSellerOtherLocation", event.target.value);
										}}
										placeholder="Enter your city or town"
										className="h-14 w-full rounded-2xl border border-[#e6e0e9] bg-[#faf8f5] px-4 text-base outline-none transition focus:border-[#5420A8] focus:ring-4 focus:ring-[#5420A8]/10"
									/>
								</div>
							)}

							<div className="mt-7 flex items-center justify-between gap-3 border-t border-[#eee9e5] pt-6">
								<button type="button" onClick={() => goToStep(2)} className={secondary}>
									← Back
								</button>
								<button type="button" disabled={locationMissing} onClick={() => goToStep(4)} className={primary}>
									Continue →
								</button>
							</div>
						</div>
					</section>
				)}

				{step === 4 && (
					<section className="mx-auto grid max-w-[1100px] animate-[introEnter_.5s_ease_both] items-center gap-8 lg:grid-cols-2 lg:gap-12">
						<div>
							<div className={`${badge} mb-5`}>STEP 5 · ALMOST THERE</div>
							<h1 className={heading}>Let&apos;s get your store ready.</h1>
							<p className="mt-5 max-w-[470px] text-base leading-8 text-[#817987]">
								Your business information is ready. The next step is setting up your seller profile
								and creating your Koombo store.
							</p>
							<div className="mt-8 space-y-4">
								{[
									"Set up your seller profile",
									"Add your business details",
									"Create your first product listing",
									"Start connecting with customers",
								].map((item, index) => (
									<div key={item} className="flex items-center gap-3">
										<div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#eee7f8] text-sm font-black text-[#5420A8]">
											{index + 1}
										</div>
										<p className="text-sm font-semibold text-[#51475d]">{item}</p>
									</div>
								))}
							</div>
						</div>

						<div className="rounded-[32px] border border-[#eee9e5] bg-white p-5 shadow-[0_20px_60px_rgba(36,19,63,.06)] sm:p-9">
							<div className="mb-6 flex items-center gap-4">
								<KoomboLogo className="h-14 w-14" />
								<div>
									<p className="text-xl font-black">Your Koombo store</p>
									<p className="text-xs text-[#817987]">Your business at a glance</p>
								</div>
							</div>
							<div className="rounded-2xl bg-[#faf8f5] p-5">
								<p className="text-[10px] font-black tracking-widest text-[#958b9e]">BUSINESS CATEGORIES</p>
								<div className="mt-3 flex flex-wrap gap-2">
									{selectedCategories.map((item) => (
										<span key={item} className="rounded-full bg-[#eee7f8] px-3 py-2 text-xs font-bold text-[#5420A8]">
											{item}
										</span>
									))}
								</div>
							</div>
							<div className="mt-4 rounded-2xl bg-[#faf8f5] p-5">
								<p className="text-[10px] font-black tracking-widest text-[#958b9e]">BUSINESS LOCATION</p>
								<p className="mt-3 flex items-center gap-2 font-extrabold text-[#5420A8]">
									<CityIcon city={selectedLocation} className="h-7 w-7" />
									{selectedLocation === "Other" ? otherLocation : selectedLocation}
								</p>
							</div>
							<div className="mt-6 rounded-2xl bg-[#f2ebfb] p-4">
								<p className="text-sm font-bold text-[#5420A8]">You&apos;re one step closer!</p>
								<p className="mt-1 text-xs leading-5 text-[#817987]">
									Complete your seller setup to start building your business on Koombo.
								</p>
							</div>
							<div className="mt-7 flex flex-col gap-3 sm:flex-row">
								<button type="button" onClick={() => goToStep(3)} className={secondary}>
									← Back
								</button>
								<button type="button" disabled={loading} onClick={continueToSetup} className={`${primary} flex-1`}>
									{loading ? "Preparing your setup..." : "Continue to setup →"}
								</button>
							</div>
						</div>
					</section>
				)}
			</div>

			<style jsx global>{`
				@keyframes columnUp {
					from { transform: translateY(0); }
					to { transform: translateY(-50%); }
				}
				@keyframes columnDown {
					from { transform: translateY(-50%); }
					to { transform: translateY(0); }
				}
				@keyframes introEnter {
					from { opacity: 0; transform: translateY(20px); }
					to { opacity: 1; transform: none; }
				}
				@keyframes introEnterReverse {
					from { opacity: 0; transform: translateY(-20px); }
					to { opacity: 1; transform: none; }
				}
				@keyframes progressShine {
					from { transform: translateX(-100%); }
					to { transform: translateX(200%); }
				}
				@media (prefers-reduced-motion: reduce) {
					[class*="animate-"] {
						animation: none !important;
						transition: none !important;
					}
				}
			`}</style>
		</main>
	);
}