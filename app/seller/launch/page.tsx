'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function SellerLaunchPage() {
  const router = useRouter()

  useEffect(() => {
    const token = localStorage.getItem('seller_token') || localStorage.getItem('token')
    const sellerId = localStorage.getItem('seller_id') || localStorage.getItem('sellerId')
    if (token && sellerId) {
      router.replace(`/seller/dashboard/${encodeURIComponent(sellerId)}`)
      return
    }
    router.replace('/seller/signin')
  }, [router])

  return (
    <main className="grid min-h-dvh place-items-center bg-[#F8F7FB] text-[#5420A8]">
      <span className="h-8 w-8 animate-spin rounded-full border-4 border-[#5420A8]/20 border-t-[#5420A8]" aria-label="Opening Koombo Seller" />
    </main>
  )
}
