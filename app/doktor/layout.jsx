"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { 
  Stethoscope, Menu, X, LayoutDashboard, Clock, History, LogOut 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ModeToggle } from "@/components/ModeToggle"; 

export default function DoktorLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname(); 
  const [menuAcik, setMenuAcik] = useState(false);
  const [user, setUser] = useState(null);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUserName(JSON.parse(storedUser).name);
    }
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (!storedUser) {
      router.replace("/auth/giris");
      return;
    }
    const userData = JSON.parse(storedUser);
    if (userData.role !== 'DOCTOR') {
      router.replace("/auth/giris");
      return;
    }
    setUser(userData);
  }, [router]);

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
         <p className="text-primary font-bold animate-pulse text-lg tracking-widest uppercase">Yükleniyor...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background transition-colors duration-300 flex flex-col font-sans">
      <aside className={`fixed inset-y-0 left-0 z-50 w-80 bg-card border-r border-border shadow-2xl transform transition-transform duration-500 ${menuAcik ? "translate-x-0" : "-translate-x-full"}`}>
         <div className="p-8 flex flex-col h-full">
            <div className="flex items-center justify-between mb-10 text-primary">
               <div className="flex items-center gap-2 font-black text-2xl tracking-tighter">
                  <Stethoscope size={30} /> <span>HRYS</span>
               </div>
               <Button variant="ghost" size="icon" onClick={() => setMenuAcik(false)} className="hover:bg-muted text-muted-foreground"><X /></Button>
            </div>
            <nav className="space-y-2 flex-1">
               <Link href="/doktor" onClick={() => setMenuAcik(false)}>
                 <Button variant="ghost" className={`w-full justify-start gap-3 rounded-2xl h-12 font-bold transition-all ${pathname === '/doktor' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                    <LayoutDashboard size={20}/> Panel Özeti
                 </Button>
               </Link>
               
               <Link href="/doktor/saatlerim" onClick={() => setMenuAcik(false)}>
                 <Button variant="ghost" className={`w-full justify-start gap-3 rounded-2xl h-12 font-bold transition-all ${pathname === '/doktor/saatlerim' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                    <Clock size={20}/> Çalışma Saatlerim
                 </Button>
               </Link>

               <Link href="/doktor/arsiv" onClick={() => setMenuAcik(false)}>
                 <Button variant="ghost" className={`w-full justify-start gap-3 rounded-2xl h-12 font-bold transition-all ${pathname === '/doktor/arsiv' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                    <History size={20}/> Randevu Arşivi
                 </Button>
               </Link>
            </nav>

            <Button 
              variant="ghost" 
              className="mt-auto text-destructive justify-start gap-3 h-12 rounded-2xl hover:bg-destructive/10"
              onClick={() => {
                localStorage.removeItem("user");
                router.push("/auth/giris");
              }}
            >
               <LogOut size={20}/> Güvenli Çıkış
            </Button>
         </div>
      </aside>

      {menuAcik && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 cursor-pointer transition-opacity"
          onClick={() => setMenuAcik(false)}
        />
      )}

      {/* --- Header --- */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border px-6 h-20 flex items-center justify-between transition-colors">
        <div className="flex items-center gap-4">
          <Button variant="secondary" size="icon" onClick={() => setMenuAcik(true)} className="rounded-xl bg-muted hover:bg-muted/80 text-foreground">
            <Menu size={20} />
          </Button>
          <div className="hidden sm:block">
            <p className="text-xs font-bold text-primary uppercase">Doktor Paneli</p>
            <p className="font-black text-foreground uppercase tracking-tighter">Poliklinik Akışı</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
    <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-none px-4 py-1.5 animate-pulse hidden sm:flex">
        Sistem Aktif
    </Badge>
  
    <ModeToggle />
    <div 
      className="w-10 h-10 bg-primary text-primary-foreground rounded-xl flex items-center justify-center font-black text-lg shadow-md shadow-primary/20 hover:scale-105 transition-transform cursor-pointer"
      title={userName} 
    >
      {userName ? userName.charAt(0).toUpperCase() : "D"}
    </div>
</div>
      </header>
      <main className="flex-1 overflow-x-hidden">
        {children}
      </main>

    </div>
  );
}