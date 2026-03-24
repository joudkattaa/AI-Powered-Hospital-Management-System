"use client"; // ضروري جداً

import { useRouter, usePathname } from "next/navigation"; // 👈 استيراد usePathname
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ModeToggle } from "@/components/ModeToggle";
import { ChevronLeft } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname(); 

  const handleBack = () => {
    const mainAuthPages = ["/auth/giris", "/yonetici/giris","/auth/hasta-giris"];

    if (mainAuthPages.includes(pathname)) {
      
      router.push("/");
    } else {
      router.back();
    }
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-background text-foreground flex flex-col items-center justify-center transition-colors duration-500">
      
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[80%] h-[80%] rounded-full blur-[170px] bg-primary/40 animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full blur-[120px] bg-blue-600/10"></div>
      </div>

      <button 
        onClick={handleBack} 
        className="absolute top-3 left-6 z-50 flex items-center justify-center w-9 h-9 rounded-full border border-border bg-card text-muted-foreground hover:bg-muted hover:text-primary transition-all duration-300 shadow-sm cursor-pointer"
        title="Geri Dön"
      >
        <ChevronLeft size={20} />
      </button>
      
      <div className="absolute top-3 right-6 z-50 flex gap-3">
        <LanguageSwitcher />
        <ModeToggle />
      </div>

      <div className="relative z-10 w-full flex justify-center p-4 md:p-8 mt-5">
        {children}
      </div>
      
    </div>
  );
}