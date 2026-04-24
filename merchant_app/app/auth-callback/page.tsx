"use client";

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function AuthCallback() {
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
        mobile: '', // optional
        name,
        role
      }));
      
      // Critical: Set the cookie so the middleware on port 3002 accepts the session
      document.cookie = `krishi_token=${token}; path=/; max-age=${7 * 24 * 60 * 60}; sameSite=lax`;

      // Redirect to dashboard now that we have the local session
      router.replace('/merchant/dashboard');
    } else {
      // Something went wrong, back to login
      window.location.href = 'http://localhost:3001/login';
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
