"use client";
import { LanguageSwitcher } from "@/components/LanguageSwitcher"; 
import { ModeToggle } from "@/components/ModeToggle";
import { motion } from "framer-motion"; 
import Link from "next/link";
import { 
  Stethoscope, 
  ShieldCheck, 
  ArrowRight,
  UserRound 
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";


export default function Home() {
  const { t } = useLanguage();
  return (
    <div className="min-h-screen transition-colors duration-500 ease-in-out bg-background text-foreground font-sans overflow-hidden relative px-10">
    
      {/* تأثيرات الخلفية */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full blur-[120px] bg-primary/20 transition-all duration-500"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full blur-[120px] bg-blue-500/10 transition-all duration-500"></div>
      </div>

      <header className="relative z-50 flex justify-between items-center p-3 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          {/* <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg shadow-primary/20 bg-primary">
            <span className="text-primary-foreground font-bold text-xl">H</span>
          </div>
          <span className="font-bold text-2xl tracking-tight hidden sm:block">HRYS</span> */}
        </div>
        <div className="flex gap-3">
          <LanguageSwitcher />
          <ModeToggle />
        </div>
      </header>

      <main className="relative z-10 flex flex-col items-center justify-center px-4 min-h-[85vh]">
        
        <motion.div 
          initial={{ opacity: 0, y: 30 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.6 }}
          className="text-center max-w-4xl mx-auto mb-12"
        >
          <span className="inline-block py-1 px-3 rounded-full text-xs font-bold tracking-wider mb-4 border border-primary/30 text-primary bg-primary/10 italic">
            SYSTEM V.3.0
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold mb-5 leading-tight tracking-tighter italic">
             <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-600">
              {t('anaBaslik1') || "Hastane Randevu"}
             </span>
             <br />
             {t('anaBaslik2') || "Yönetim Sistemi"}
          </h1>
          <p className="max-w-2xl mx-auto text-muted-foreground font-medium italic">
            {t('karsilamaMetni') || "Sağlık hizmetlerine erişimin en hızlı, güvenli ve modern yolu. Lütfen giriş yapmak istediğiniz portalı seçiniz."}
          </p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl mx-auto">
          <Link href="/auth/hasta-giris" className="group">
            <motion.div 
              whileHover={{ y: -8 }}
              className="relative overflow-hidden p-8 rounded-[2.5rem] border border-border bg-card shadow-xl transition-all duration-300 h-full flex flex-col justify-between hover:border-emerald-500/50 group-hover:shadow-emerald-500/10"
            >
              <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110 duration-500">
                <UserRound size={120} className="text-emerald-500" />
              </div>
              <div>
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6 text-white shadow-lg shadow-emerald-500/30 transition-transform group-hover:scale-110 duration-300 bg-emerald-500">
                  <UserRound size={32} />
                </div>
                <h3 className="text-2xl font-black mb-2 group-hover:text-emerald-500 transition-colors italic">{t('hastaGirisi') || "Hasta Girişi"}</h3>
                <p className="text-sm mb-6 text-muted-foreground font-medium italic">
                  {t('hastaGirisAciklama') || "Randevu almak, sonuç görüntülemek ve geçmişinizi takip etmek için."}
                </p>
              </div>
              <div className="flex items-center gap-2 font-bold text-sm text-emerald-500">
                {t('girisYap') || "Giriş Yap"}{" "}<ArrowRight size={18} className="group-hover:translate-x-2 transition-transform duration-300" />
              </div>
            </motion.div>
          </Link>

          {/* خيار الدكتور */}
          <Link href="/auth/giris" className="group">
            <motion.div 
              whileHover={{ y: -8 }}
              className="relative overflow-hidden p-8 rounded-[2.5rem] border border-border bg-card shadow-xl transition-all duration-300 h-full flex flex-col justify-between hover:border-primary/50 group-hover:shadow-primary/10"
            >
              <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110 duration-500">
                <Stethoscope size={120} className="text-primary" />
              </div>
              <div>
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6 text-primary-foreground shadow-lg shadow-primary/30 transition-transform group-hover:scale-110 duration-300 bg-primary">
                  <Stethoscope size={32} />
                </div>
                <h3 className="text-2xl font-black mb-2 group-hover:text-primary transition-colors italic">{t('doktorGirisi') || "Doktor Girişi"}</h3>
                <p className="text-sm mb-6 text-muted-foreground font-medium italic">
                  {t('doktorGirisAciklama') || "Poliklinik akışı, günlük vizite ve hasta yönetimi için doktor paneli."}
                </p>
              </div>
              <div className="flex items-center gap-2 font-bold text-sm text-primary">
                {t('sistemeGir') || "Sisteme Gir"}{" "} <ArrowRight size={18} className="group-hover:translate-x-2 transition-transform duration-300" />
              </div>
            </motion.div>
          </Link>

          {/* خيار المدير */}
          <Link href="/yonetici/yonetici-giris" className="group">
            <motion.div 
              whileHover={{ y: -8 }}
              className="relative overflow-hidden p-8 rounded-[2.5rem] border border-border bg-card shadow-xl transition-all duration-300 h-full flex flex-col justify-between hover:border-blue-600/50 group-hover:shadow-blue-600/10"
            >
              <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110 duration-500">
                <ShieldCheck size={120} className="text-blue-600" />
              </div>
              <div>
                <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mb-6 text-white shadow-lg shadow-blue-600/30 transition-transform group-hover:scale-110 duration-300">
                  <ShieldCheck size={32} />
                </div>
                <h3 className="text-2xl font-black mb-2 group-hover:text-blue-600 transition-colors italic">{t('yoneticiPaneli') || "Yönetici Paneli"}</h3>
                <p className="text-sm mb-6 text-muted-foreground font-medium italic">
                  {t('yoneticiAciklama') || "Hastane atamaları, sistem logları ve idari ayarlar için."}
                </p>
              </div>
              <div className="flex items-center gap-2 font-bold text-sm text-blue-600">
                {t('yonetimiAc') || "Yönetimi Aç"}{" "}<ArrowRight size={18} className="group-hover:translate-x-2 transition-transform duration-300" />
              </div>
            </motion.div>
          </Link>

        </div>
      </main>

      <footer className="text-center py-8 text-[10px] relative z-10 text-muted-foreground font-bold tracking-[3px] uppercase italic">
        © 2026 T.C. Sağlık Bakanlığı - Randevu Yönetim Sistemi
      </footer>
    </div>
  );
}