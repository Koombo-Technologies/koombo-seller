"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const unsplash = (id: string, width = 800) =>
	`https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=85`;

const banku = "https://commons.wikimedia.org/wiki/Special:FilePath/Banku_with_Okro_Soup.jpg";
const marketWoman =
	"https://sustainablestories.africa/assets/cms-images/_rect4by3800/10950/Ghana%E2%80%99s-Informal-Women-Entrepreneurs-News-Publication.webp";
const ps4 = unsplash("1606813907291-d86efa9b94db", 1200);
const fashion = unsplash("1483985988355-763728e1935b");
const electronics = unsplash("1498049794561-7780e7231661");
const phones = unsplash("1511707171634-5f897ff02aa9");
const books = unsplash("1512820790803-83ca734da794");
const sports = unsplash("1461896836934-ffe607ba8211");
const cars = unsplash("1492144534655-ae79c964c9d7");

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
	["Fashion", "Clothing, shoes, bags and accessories", fashion],
	["Electronics", "Gadgets, appliances and electronic devices", electronics],
	["Phones & Accessories", "Smartphones, cases and phone accessories", phones],
	["Food & Beverages", "Meals, drinks, snacks and local dishes", banku],
	["Groceries & Supermarket", "Foodstuffs, household supplies and groceries", unsplash("1542838132-92c53300491e")],
	["Beauty & Personal Care", "Skincare, makeup, hair and beauty products", unsplash("1596462502278-27bfdc403348")],
	["Books & Stationery", "Books, novels, pens and school supplies", books],
	["Home & Furniture", "Furniture, decorations and home essentials", unsplash("1600210492486-724fe5c67fb0")],
	["Sports & Fitness", "Sportswear, gym equipment and accessories", sports],
	["Cars & Automotive", "Cars, vehicle parts and accessories", cars],
	["Baby & Kids", "Baby products, children's clothing and toys", unsplash("1516627145497-ae6968895b74")],
	["Toys & Games", "Gaming consoles, PS4 controllers, toys and board games", ps4],
	["Health & Wellness", "Wellness products and health essentials", unsplash("1505751172876-fa1923c5c528")],
	["Art & Crafts", "Handmade products, artwork and creative pieces", unsplash("1513364776144-60967b0f800f")],
	["Music & Instruments", "Musical instruments and audio equipment", unsplash("1511379938547-c1f69419868d")],
	["Pet Supplies", "Pet food, accessories and animal essentials", unsplash("1450778869180-41d0601e046e")],
	["Industrial & Business", "Business equipment, tools and supplies", unsplash("1581092160562-40aa08e78837")],
	["Others", "Something different? Your business belongs here.", unsplash("1441986300917-64674bd600d8")],
].map(([name, description, image]) => ({ name, description, image }));

const introImages = [
	[
		[fashion, "Fashion", "h-[190px] sm:h-[250px]"],
		[marketWoman, "African market business", "h-[230px] sm:h-[280px]"],
		[electronics, "Technology", "h-[220px] sm:h-[290px]"],
		[banku, "Banku & Okro Soup", "h-[170px] sm:h-[220px]"],
		[phones, "Smart devices", "h-[190px] sm:h-[240px]"],
		[cars, "Cars & automotive", "h-[210px] sm:h-[270px]"],
	],
	[
		[books, "Books & learning", "h-[200px] sm:h-[260px]"],
		[sports, "Sports", "h-[240px] sm:h-[300px]"],
		[marketWoman, "African market entrepreneurs", "h-[210px] sm:h-[270px]"],
		[fashion, "Fashion", "h-[180px] sm:h-[230px]"],
		[phones, "Electronics", "h-[220px] sm:h-[280px]"],
		[ps4, "Gaming consoles", "h-[190px] sm:h-[240px]"],
	],
];

const pinShapes = ["aspect-[3/4]", "aspect-square", "aspect-[2/3]", "aspect-[4/5]", "aspect-[5/6]"];

const badge =
	"inline-flex items-center gap-2 rounded-full bg-[#eee7f8] px-4 py-2 text-[10px] font-black tracking-[.16em] text-[#5420A8] sm:text-xs";
const heading = "text-4xl font-black leading-[1.08] tracking-[-.05em] sm:text-5xl lg:text-6xl";
const primary =
	"flex items-center justify-center gap-3 rounded-2xl bg-[#5420A8] px-8 py-4 font-extrabold text-white shadow-lg transition hover:bg-[#421582] disabled:cursor-not-allowed disabled:opacity-40";
const secondary = "rounded-2xl border border-[#e6e0e9] bg-white px-6 py-4 font-bold";

function KoomboLogo({ className = "h-11 w-11" }: { className?: string }) {
	return <img src="/logo.png" alt="Koombo logo" className={`${className} shrink-0 object-contain`} />;
}

function PinterestVisual({ slide }: { slide: number }) {
	const columns = [
		{ items: [0, 1, 2], motion: "animate-[columnUp_25s_linear_infinite]" },
		{ items: [3, 4, 5], motion: "-mt-24 animate-[columnDown_30s_linear_infinite]" },
		{ items: [2, 3, 4], motion: "-mt-12 animate-[columnUp_27s_linear_infinite]" },
	];

	return (
		<div className="relative mx-auto h-[410px] w-full max-w-[540px] overflow-hidden rounded-[35px] bg-[#f0eaf5] sm:h-[510px] lg:h-[650px]">
			<div className="absolute inset-0 grid grid-cols-3 gap-3 px-3">
				{columns.map((column, c) => (
					<div key={c} className={column.motion}>
						{[...column.items, ...column.items].map((item, i) => {
							const [src, label, size] = introImages[slide][item];

							return (
								<div
									key={i}
									className={`float-card float-card-${(i + c) % 6} group relative mb-3 w-full overflow-hidden rounded-[22px] bg-[#e9e2ed] shadow-sm ${size}`}
								>
									<div
										className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
										style={{ backgroundImage: `url("${src}")` }}
									/>
									<div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
									<p className="absolute bottom-0 left-0 p-3 text-xs font-bold text-white sm:p-4 sm:text-sm">
										{label}
									</p>
								</div>
							);
						})}
					</div>
				))}
			</div>

			<div className="absolute bottom-7 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/70 bg-white/95 px-5 py-3 shadow-xl backdrop-blur-md sm:px-7 sm:py-4">
				<KoomboLogo className="h-10 w-10" />
				<div>
					<p className="text-sm font-black">Koombo</p>
					<p className="whitespace-nowrap text-[9px] font-bold tracking-widest text-[#5420A8]">
						SELL. SHARE. GROW.
					</p>
				</div>
			</div>
		</div>
	);
}

function PinCard({
	category,
	shape,
	selected,
	onClick,
}: {
	category: (typeof categories)[number];
	shape: string;
	selected: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			aria-pressed={selected}
			title={category.description}
			className="group mb-3 block w-full break-inside-avoid text-left focus:outline-none sm:mb-4"
		>
			<div
				className={`relative overflow-hidden rounded-2xl bg-[#e9e2ed] ${shape} group-focus-visible:ring-4 group-focus-visible:ring-[#5420A8]/40 ${
					selected ? "ring-[3px] ring-[#5420A8] ring-offset-2 ring-offset-[#faf8f5]" : ""
				}`}
			>
				<img
					src={category.image.replace("w=800", "w=400")}
					alt=""
					loading="lazy"
					className="absolute inset-0 h-full w-full object-cover"
				/>
				<div
					className={`absolute inset-0 transition-colors ${
						selected ? "bg-[#24133F]/35" : "group-hover:bg-black/25"
					}`}
				/>
				<span
					className={`absolute right-2 top-2 rounded-full px-3 py-1.5 text-[11px] font-bold text-white shadow-md transition-opacity ${
						selected
							? "bg-[#24133F]"
							: "bg-[#5420A8] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
					}`}
				>
					{selected ? "✓ Selected" : "Select"}
				</span>
			</div>

			<span
				className={`mt-2 block px-1 text-xs font-bold leading-4 sm:text-[13px] ${
					selected ? "text-[#5420A8]" : ""
				}`}
			>
				{category.name}
			</span>
		</button>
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
						<Link
							href="/seller/signin"
							className="rounded-full px-5 py-2.5 text-sm font-bold text-[#716979] no-underline transition hover:bg-white"
						>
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

			<div className="mx-auto max-w-[1600px] px-5 py-8 sm:px-8 lg:px-14 lg:py-12 xl:px-20">
				{step < 2 && (
					<section
						key={step}
						className={`grid min-h-[650px] items-center gap-10 lg:grid-cols-2 lg:gap-16 ${
							direction === 1
								? "animate-[introEnter_.5s_ease_both]"
								: "animate-[introEnterReverse_.5s_ease_both]"
						}`}
					>
						<div className="order-2 lg:order-1">
							<div className={`${badge} mb-5`}>
								<span className="h-2 w-2 rounded-full bg-[#5420A8]" />
								{slides[step].eyebrow}
							</div>
							<h1 className="max-w-[650px] text-[43px] font-black leading-[1.05] tracking-[-.055em] sm:text-6xl lg:text-7xl xl:text-[82px]">
								{slides[step].title}
							</h1>
							<p className="mt-6 max-w-[510px] text-base leading-8 text-[#817987] sm:text-lg lg:text-xl">
								{slides[step].description}
							</p>

							<div className="mt-9 flex items-center gap-3">
								{slides.map((item, i) => (
									<button
										key={item.eyebrow}
										type="button"
										onClick={() => goToStep(i)}
										aria-label={`Go to slide ${i + 1}`}
										className={`h-2 rounded-full transition-all ${
											step === i ? "w-10 bg-[#5420A8]" : "w-2 bg-[#d8d0df]"
										}`}
									/>
								))}
							</div>

							<div className="mt-9 flex gap-3">
								{step > 0 && (
									<button type="button" onClick={() => goToStep(step - 1)} className={secondary}>
										Back
									</button>
								)}
								<button type="button" onClick={() => goToStep(step + 1)} className={`${primary} min-w-[190px]`}>
									Continue <span className="text-xl">→</span>
								</button>
							</div>
						</div>

						<div className="order-1 lg:order-2">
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

						<div className="columns-3 gap-3 px-1 pt-1 sm:columns-4 sm:gap-4 lg:columns-5 xl:columns-6">
							{categories.map((category, index) => (
								<PinCard
									key={category.name}
									category={category}
									shape={pinShapes[index % pinShapes.length]}
									selected={selectedCategories.includes(category.name)}
									onClick={() => toggleCategory(category.name)}
								/>
							))}
						</div>

						<div className="sticky bottom-0 z-20 mt-6 border-t border-[#eee9e5] bg-[#faf8f5]/95 py-4 backdrop-blur-xl">
							<div className="mx-auto flex max-w-[640px] items-center justify-between gap-3">
								<button type="button" onClick={() => goToStep(1)} className={secondary}>
									Back
								</button>
								<p aria-live="polite" className="text-xs font-bold text-[#5420A8] sm:text-sm">
									{selectedCategories.length} selected
								</p>
								<button
									type="button"
									disabled={selectedCategories.length === 0}
									onClick={() => goToStep(3)}
									className={primary}
								>
									Continue
								</button>
							</div>
						</div>
					</section>
				)}

				{step === 3 && (
					<section className="mx-auto grid max-w-[1100px] animate-[introEnter_.5s_ease_both] items-center gap-12 lg:grid-cols-[.9fr_1.1fr]">
						<div>
							<div className={`${badge} mb-5`}>STEP 4 · YOUR LOCATION</div>
							<h1 className={heading}>Where is your business located?</h1>
							<p className="mt-5 max-w-[460px] text-base leading-8 text-[#817987]">
								Choose the city where you operate. This helps customers discover businesses and
								products available around them.
							</p>
							<div className="mt-8 flex items-center gap-3 rounded-3xl bg-[#eee7f8] p-5">
								<span className="text-2xl">📍</span>
								<div>
									<p className="text-sm font-extrabold text-[#5420A8]">Reach nearby customers</p>
									<p className="mt-1 text-xs leading-5 text-[#817987]">
										Your location helps Koombo connect your business with local buyers.
									</p>
								</div>
							</div>
						</div>

						<div className="rounded-[30px] border border-[#eee9e5] bg-white p-5 shadow-[0_20px_60px_rgba(36,19,63,.05)] sm:p-8">
							<h2 className="mb-2 text-xl font-black">Select your city</h2>
							<p className="mb-6 text-sm text-[#817987]">Where do you currently operate?</p>

							<div className="grid gap-3 sm:grid-cols-2">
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
											className={`flex min-h-[85px] items-center justify-between rounded-2xl border-2 px-5 py-4 text-left transition-all hover:-translate-y-1 hover:shadow-lg ${
												active
													? "border-[#5420A8] bg-[#f2ebfb] text-[#5420A8]"
													: "border-[#eee9e5] bg-white hover:border-[#d8c6ef]"
											}`}
										>
											<span className="flex items-center gap-3 font-bold">
												<span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f1ecf6] text-lg">
													{location === "Other" ? "📍" : "🏙️"}
												</span>
												{location}
											</span>
											<span
												className={`grid h-6 w-6 place-items-center rounded-full border text-xs ${
													active ? "border-[#5420A8] bg-[#5420A8] text-white" : "border-[#ded8e4] bg-white"
												}`}
											>
												{active ? "✓" : ""}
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
					<section className="mx-auto grid max-w-[1100px] animate-[introEnter_.5s_ease_both] items-center gap-12 lg:grid-cols-2">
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

						<div className="rounded-[32px] border border-[#eee9e5] bg-white p-6 shadow-[0_20px_60px_rgba(36,19,63,.06)] sm:p-9">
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
								<p className="mt-3 font-extrabold text-[#5420A8]">
									📍 {selectedLocation === "Other" ? otherLocation : selectedLocation}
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
				@keyframes cardFloat {
					0%, 100% { transform: translateY(0); }
					50% { transform: translateY(-12px); }
				}
				.float-card-0 { animation: cardFloat 5s ease-in-out infinite; }
				.float-card-1 { animation: cardFloat 6s ease-in-out infinite -1s; }
				.float-card-2 { animation: cardFloat 5.5s ease-in-out infinite -2s; }
				.float-card-3 { animation: cardFloat 6.5s ease-in-out infinite -3s; }
				.float-card-4 { animation: cardFloat 5s ease-in-out infinite -4s; }
				.float-card-5 { animation: cardFloat 6s ease-in-out infinite -2.5s; }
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
					.float-card,
					[class*="animate-"] {
						animation: none !important;
						transition: none !important;
					}
				}
			`}</style>
		</main>
	);
}