"use client";
import { LanguageSwitcher } from "@/components/LanguageSwitcher"; 
import { ModeToggle } from "@/components/ModeToggle";
import { useState, useEffect } from "react";
import { motion } from "framer-motion"; 
import Link from "next/link";
import { 
  Stethoscope, 
  ShieldCheck, 
  ArrowRight, 
} from "lucide-react";

export default function Home() {
  const [isDark] = useState(false);
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  return (
    <div className="min-h-screen transition-colors duration-500 ease-in-out bg-background text-foreground font-sans overflow-hidden relative">
    
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full blur-[120px] bg-primary/20 transition-all duration-500"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full blur-[120px] bg-blue-500/10 transition-all duration-500"></div>
      </div>
      <header className="relative z-50 flex justify-between items-center p-3 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg shadow-primary/20 bg-primary">
            <span className="text-primary-foreground font-bold text-xl">M</span>
          </div>
          <span className="font-bold text-2xl tracking-tight hidden sm:block">MHRS</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="absolute top-3 right-6 z-50 flex gap-3  ">
                  <LanguageSwitcher />
                  <ModeToggle />
                </div>
        </div>
      </header>
      <main className="relative z-10 flex flex-col items-center justify-center px-4 min-h-[80vh]">
        
        <motion.div 
          initial={{ opacity: 0, y: 30 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.6 }}
          className="text-center max-w-4xl mx-auto mb-10"
        >
          <span className="inline-block py-1 px-3 rounded-full text-xs font-bold tracking-wider mb-4 border border-primary/30 text-primary bg-primary/10">
            SYSTEM V.3.0
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold mb-5 leading-tight">
             <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-600">
               Merkezi Hekim
             </span>
             <br />
             Randevu Sistemi
          </h1>
          <p className=" max-w-2xl mx-auto text-muted-foreground">
            Sağlık hizmetlerine erişimin en hızlı, güvenli ve modern yolu.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl mx-auto">
          <Link href="/auth/giris" className="group">
            <motion.div 
              whileHover={{ y: -5 }}
              className="relative overflow-hidden p-8 rounded-3xl border border-border bg-card shadow-xl transition-all duration-300 h-full flex flex-col justify-between hover:border-primary/50 group-hover:shadow-primary/10"
            >
              <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110 duration-500">
                <Stethoscope size={120} className="text-primary" />
              </div>
              
              <div>
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6 text-primary-foreground shadow-lg shadow-primary/30 transition-transform group-hover:scale-110 duration-300 bg-primary">
                  <Stethoscope size={32} />
                </div>
                <h3 className="text-2xl font-bold mb-2 group-hover:text-primary transition-colors">Doktor Girişi</h3>
                <p className="text-sm mb-6 text-muted-foreground">
                   Poliklinik, randevu ve hasta yönetimi için doktor paneli.
                </p>
              </div>

              <div className="flex items-center gap-2 font-bold text-sm text-primary">
                Giriş Yap <ArrowRight size={18} className="group-hover:translate-x-2 transition-transform duration-300" />
              </div>
            </motion.div>
          </Link>
          <Link href="/yonetici/yonetici-giris" className="group">
            <motion.div 
              whileHover={{ y: -5 }}
              className="relative overflow-hidden p-8 rounded-3xl border border-border bg-card shadow-xl transition-all duration-300 h-full flex flex-col justify-between hover:border-blue-500/50 group-hover:shadow-blue-500/10"
            >
              <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110 duration-500">
                <ShieldCheck size={120} className="text-blue-500" />
              </div>

              <div>
                <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center mb-6 text-white shadow-lg shadow-blue-500/30 transition-transform group-hover:scale-110 duration-300">
                  <ShieldCheck size={32} />
                </div>
                <h3 className="text-2xl font-bold mb-2 group-hover:text-blue-500 transition-colors">Yönetici Paneli</h3>
                <p className="text-sm mb-6 text-muted-foreground">
                   Hastane, doktor atamaları ve sistem ayarları.
                </p>
              </div>

              <div className="flex items-center gap-2 font-bold text-sm text-blue-500">
                Yönetimi Aç <ArrowRight size={18} className="group-hover:translate-x-2 transition-transform duration-300" />
              </div>
            </motion.div>
          </Link>

        </div>
      </main>

      <footer className="text-center py-8 text-xs relative z-10 text-muted-foreground">
        © 2026 T.C. Sağlık Bakanlığı - Tüm Hakları Saklıdır.
      </footer>

    </div>
  );
}