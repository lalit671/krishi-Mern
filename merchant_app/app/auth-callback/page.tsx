"use client";

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';

const FARMER_APP_URL = process.env.NEXT_PUBLIC_FARMER_APP_URL || 'http://localhost:3001';

// Inner component that uses useSearchParams — must be inside <Suspense>
function AuthCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const token = searchParams.get('token');
    const role = searchParams.get('role');
    const userId = searchParams.get('userId');
    const name = searchParams.get('name');

    if (token && role === 'merchant') {
      localStorage.setItem('krishi_token', token);
      localStorage.setItem('krishi_user', JSON.stringify({
        userId,
        mobile: '',
        name,
        role
      }));

      // Set the cookie so the middleware accepts the session
      document.cookie = `krishi_token=${token}; path=/; max-age=${7 * 24 * 60 * 60}; sameSite=lax`;

      router.replace('/merchant/dashboard');
    } else {
      // Use env variable instead of hard-coded localhost
      window.location.href = `${FARMER_APP_URL}/login`;
    }
  }, [searchParams, router]);

  return (
    <div className="min-h-screen bg-[#0d1322] flex flex-col items-center justify-center p-6 text-white font-sans">
      <Loader2 className="w-12 h-12 text-[#10b981] animate-spin mb-4" />
      <h1 className="text-xl font-bold">Synchronizing Session...</h1>
      <p className="text-zinc-400 mt-2 text-sm">Entering Merchant Portal</p>
    </div>
  );
}

// Outer component wraps inner in Suspense — required by Next.js for useSearchParams
export default function AuthCallback() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0d1322] flex flex-col items-center justify-center p-6 text-white font-sans">
        <Loader2 className="w-12 h-12 text-[#10b981] animate-spin mb-4" />
        <h1 className="text-xl font-bold">Loading...</h1>
      </div>
    }>
      <AuthCallbackInner />
    </Suspense>
  );
}
