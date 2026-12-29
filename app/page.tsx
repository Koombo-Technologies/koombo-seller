"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SellerSplashPage() {
  const router = useRouter();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const token = localStorage.getItem("seller_token") || localStorage.getItem("token");
      const sellerId = localStorage.getItem("seller_id") || localStorage.getItem("sellerId");
      router.replace(token && sellerId ? `/seller/dashboard/${encodeURIComponent(sellerId)}#seller_token=${encodeURIComponent(token)}` : "/onboarding");
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [router]);

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center bg-[#F8F6F1] text-[#24133F]">
      <div className="grid h-28 w-28 place-items-center rounded-[28px] bg-white shadow-[0_24px_60px_rgba(84,32,168,.16)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Koombo" className="h-20 w-20 object-contain" />
      </div>
      <div className="mt-5 text-center"><strong className="text-2xl">Koombo</strong><span className="mt-2 block text-xs font-extrabold tracking-[.25em] text-[#5420A8]">SELLER</span></div>
      <div className="absolute bottom-14 h-1 w-32 overflow-hidden rounded-full bg-[#DFDAE6]"><span className="block h-full animate-[sellerLoad_1.8s_ease_forwards] origin-left rounded-full bg-[#5420A8]" /></div>
      <style>{`@keyframes sellerLoad{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>
    </main>
  );
}
