"use client";

import { ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

export default function UnauthorizedPage() {
  const router = useRouter();
  const { role, logout } = useAuth();

  const handleBack = () => {
    if (role === "merchant") router.replace("/merchant/dashboard");
    else if (role === "farmer") router.replace("/dashboard");
    else router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-[#0d1322] flex flex-col items-center justify-center gap-6 p-6">
      <div className="w-20 h-20 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center">
        <ShieldAlert className="w-10 h-10 text-red-400" />
      </div>
      <div className="text-center">
        <h1 className="text-2xl font-bold text-white mb-2">Access Forbidden</h1>
        <p className="text-[#bbcabf] text-sm max-w-sm">
          You don't have permission to view this page. Your current role{" "}
          {role && (
            <span className="text-[#4edea3] font-mono font-bold">({role})</span>
          )}{" "}
          is not authorized here.
        </p>
      </div>
      <div className="flex gap-3">
        <Button onClick={handleBack} className="bg-[#10b981] text-black font-bold hover:bg-[#4edea3]">
          Go to My Dashboard
        </Button>
        <Button onClick={logout} variant="outline" className="border-red-500/30 text-red-400 hover:bg-red-500/10">
          Logout
        </Button>
      </div>
    </div>
  );
}
