"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { 
  CalendarClock,HeartPulse,User, Menu, X, LayoutDashboard, CalendarPlus, History, FileText, LogOut,
  Home, CalendarDays, ClipboardList 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/ModeToggle"; 
import NotificationBell from "@/components/NotificationBell";

// ✨ 1. استيراد زر اللغات والهوك الخاص بالترجمة ✨
import { LanguageSwitcher } from "@/components/LanguageSwitcher"; // تأكدي من مسار الملف عندك
import { useLanguage } from "@/context/LanguageContext";

export default function HastaLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname(); 
  const [menuAcik, setMenuAcik] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [userName, setUserName] = useState("");
  
  // ✨ 2. استدعاء دالة الترجمة t ✨
  const { t } = useLanguage();

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUserName(JSON.parse(storedUser).name);
    }
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (!storedUser) {
      router.replace("/auth/hasta-giris");
      return;
    }
    const userData = JSON.parse(storedUser);
    if (userData.role !== 'PATIENT') {
      router.replace("/auth/hasta-giris");
      return;
    }
    setUser(userData);
  }, [router]);

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
         <p className="text-primary font-bold animate-pulse text-lg tracking-widest uppercase">
           {t('yukleniyor') || "Yükleniyor..."}
         </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background transition-colors duration-300 flex flex-col font-sans">
      <aside className={`fixed inset-y-0 left-0 rtl:left-auto rtl:right-0 z-50 w-80 bg-card border-r rtl:border-r-0 rtl:border-l border-border shadow-2xl transform transition-transform duration-500 ${
          menuAcik ? "translate-x-0" : "-translate-x-full rtl:translate-x-full"
        }`}>
         <div className="p-8 flex flex-col h-full">
            <div className="flex items-center justify-between mb-10 text-primary">
               <div className="flex items-center gap-2 font-black text-2xl tracking-tighter">
                  <HeartPulse size={30} /> <span>AHRS HASTA</span>
               </div>
               <Button variant="ghost" size="icon" onClick={() => setMenuAcik(false)} className="hover:bg-muted text-muted-foreground"><X /></Button>
            </div>
            
            <nav className="space-y-2 flex-1">
                <Link href="/hasta/hasta-profil" onClick={() => setMenuAcik(false)}>
                 <Button variant="ghost" className={`w-full justify-start gap-3 rounded-2xl h-12 font-bold transition-all ${pathname === '/hasta/hasta-profil' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                   <User size={20}/> {t('profilim') || "Profilim"}
                 </Button>
               </Link>

               <Link href="/hasta/hasta-sayfasi" onClick={() => setMenuAcik(false)}>
                 <Button variant="ghost" className={`w-full justify-start gap-3 rounded-2xl h-12 font-bold transition-all ${pathname === '/hasta/hasta-sayfasi' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                    <LayoutDashboard size={20}/> {t('anasayfa') || "Anasayfa"}
                 </Button>
               </Link>
               
               <Link href="/hasta/randevu-al" onClick={() => setMenuAcik(false)}>
                 <Button variant="ghost" className={`w-full justify-start gap-3 rounded-2xl h-12 font-bold transition-all ${pathname === '/hasta/randevu-al' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                    <CalendarPlus size={20}/> {t('randevuAl') || "Randevu Al"}
                 </Button>
               </Link>

                <Link href="/hasta/randevularim" onClick={() => setMenuAcik(false)}>
                 <Button variant="ghost" className={`w-full justify-start gap-3 rounded-2xl h-12 font-bold transition-all ${pathname === '/hasta/randevularim' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                    <CalendarClock size={20}/> {t('randevularim') || "Randevularım"}
                 </Button>
               </Link>

               <Link href="/hasta/hasta-gecmis-randevular" onClick={() => setMenuAcik(false)}>
                 <Button variant="ghost" className={`w-full justify-start gap-3 rounded-2xl h-12 font-bold transition-all ${pathname === '/hasta/hasta-gecmis-randevular' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                    <History size={20}/> {t('gecmisRandevular') || "Geçmiş Randevular"}
                 </Button>
               </Link>

               <Link href="/hasta/doktor-notlari" onClick={() => setMenuAcik(false)}>
                 <Button variant="ghost" className={`w-full justify-start gap-3 rounded-2xl h-12 font-bold transition-all ${pathname === '/hasta/doktor-notlari' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                  <FileText size={20}/> {t('doktorNotlariVeBelgelerim') || "Doktor Notları ve Belgelerim"}
                 </Button>
               </Link>
               
            </nav>

            <Button 
              variant="ghost" 
              className="mt-auto text-destructive justify-start gap-3 h-12 rounded-2xl hover:bg-destructive/10"
              onClick={() => {
                localStorage.removeItem("user");
                router.push("/auth/hasta-giris");
              }}
            >
               <LogOut size={20}/> {t('cikis') || "Çıkış Yap"}
            </Button>
         </div>
      </aside>

      {menuAcik && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 cursor-pointer transition-opacity"
          onClick={() => setMenuAcik(false)}
        />
      )}

      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border px-6 h-20 flex items-center justify-between transition-colors">
        <div className="flex items-center gap-4">
          <Button variant="secondary" size="icon" onClick={() => setMenuAcik(true)} className="rounded-xl bg-muted hover:bg-muted/80 text-foreground hidden sm:flex">
            <Menu size={20} />
          </Button>
          <div className="hidden sm:block">
            <p className="text-xs font-bold text-primary uppercase">AHRS Sistemi</p>
            <p className="font-black text-foreground uppercase tracking-tighter">{t('hastaPortali') || "Hasta Portalı"}</p>
          </div>
          <div className="sm:hidden flex items-center gap-2 font-black text-primary text-xl">
            <HeartPulse size={24} /> AHRS
          </div>
        </div>
        
        {/* ✨ 3. إضافة زر اللغات بجانب الجرس والثيم ✨ */}
        <div className="flex items-center gap-2 sm:gap-4">
          <LanguageSwitcher />
          <NotificationBell />
          <ModeToggle />
          
          <Button 
              variant="ghost" 
              className="hidden sm:flex text-destructive justify-start gap-2 h-10 rounded-xl hover:bg-destructive/10"
              onClick={() => {
                localStorage.removeItem("user");
                router.push("/auth/hasta-giris");
              }}
            >
               <LogOut size={18}/> <span className="hidden md:inline">{t('cikis') || "Çıkış"}</span>
            </Button>
            
            <div 
              className="w-10 h-10 bg-primary text-primary-foreground rounded-xl flex items-center justify-center font-black text-lg shadow-md shadow-primary/20 hover:scale-105 transition-transform cursor-pointer"
              title={userName} 
            >
              {userName ? userName.charAt(0).toUpperCase() : "H"}
            </div>
        </div>
      </header>

      <main className="flex-1 overflow-x-hidden pb-24 sm:pb-0">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 bg-card/90 backdrop-blur-lg border-t border-border z-40 px-6 py-3 flex justify-between items-center pb-safe shadow-[0_-10px_40px_rgba(0,0,0,0.05)] dark:shadow-[0_-10px_40px_rgba(0,0,0,0.2)]">
         
         <Link href="/hasta/hasta-sayfasi" className={`flex flex-col items-center gap-1.5 transition-colors ${pathname === '/hasta/hasta-sayfasi' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
            <Home size={22} className={pathname === '/hasta/hasta-sayfasi' ? 'fill-primary/20' : ''} />
            <span className="text-[10px] font-bold">{t('anasayfa') || "Anasayfa"}</span>
         </Link>

         <Link href="/hasta/randevularim" className={`flex flex-col items-center gap-1.5 transition-colors ${pathname === '/hasta/randevularim' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
            <CalendarDays size={22} className={pathname === '/hasta/randevularim' ? 'fill-primary/20' : ''} />
            <span className="text-[10px] font-bold">{t('randevularim') || "Randevularım"}</span>
         </Link>

         <Link href="/hasta/doktor-notlari" className={`flex flex-col items-center gap-1.5 transition-colors ${pathname === '/hasta/doktor-notlari' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
            <ClipboardList size={22} className={pathname === '/hasta/doktor-notlari' ? 'fill-primary/20' : ''} />
            <span className="text-[10px] font-bold">{t('doktornotlari') || "notlar"}</span>
         </Link>

         <button 
           onClick={() => setMenuAcik(true)} 
           className="flex flex-col items-center gap-1.5 text-muted-foreground hover:text-primary transition-colors"
         >
            <div className="bg-muted w-10 h-8 rounded-xl flex items-center justify-center">
              <Menu size={20} className="text-foreground" />
            </div>
            <span className="text-[10px] font-bold mt-[-2px]">{t('menu') || "Menü"}</span>
         </button>

      </div>

    </div>
  );
}