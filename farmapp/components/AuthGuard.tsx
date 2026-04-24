"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, type UserRole } from "@/context/AuthContext";
import { Loader2, ShieldAlert } from "lucide-react";

interface AuthGuardProps {
  children: React.ReactNode;
  /** If provided, only users with this role can access the page. */
  requiredRole?: UserRole | UserRole[];
}

export default function AuthGuard({ children, requiredRole }: AuthGuardProps) {
  const { isAuthenticated, role, isLoading } = useAuth();
  const router = useRouter();

  const allowedRoles = requiredRole
    ? Array.isArray(requiredRole) ? requiredRole : [requiredRole]
    : null;

  const hasRole = !allowedRoles || (!!role && allowedRoles.includes(role));

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    if (!hasRole) {
      router.replace("/unauthorized");
    }
  }, [isLoading, isAuthenticated, hasRole, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0d1322] flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-10 h-10 text-[#10b981] animate-spin" />
        <p className="text-[#bbcabf] text-sm font-mono tracking-wider">AUTHENTICATING...</p>
      </div>
    );
  }

  if (!isAuthenticated || !hasRole) {
    return (
      <div className="min-h-screen bg-[#0d1322] flex flex-col items-center justify-center gap-4">
        <ShieldAlert className="w-12 h-12 text-red-500/70" />
        <p className="text-red-400 text-sm font-mono tracking-wider">ACCESS DENIED</p>
        <p className="text-[#bbcabf] text-xs">Redirecting...</p>
      </div>
    );
  }

  return <>{children}</>;
}
