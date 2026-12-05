"use client";
import { useStoredUser, useHydrated } from '@/hooks/use-browser-state';
import type { BrowserUser } from '@/lib/client-types';

import React from 'react';
import { UserCircle, Mail, Award, Clock, Activity, Stethoscope, IdCard, Building, Globe, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useLanguage } from "@/context/LanguageContext";

export default function DoktorProfil() {
  const { t } = useLanguage();
  const cachedUser = useStoredUser();
  const hydrated = useHydrated();
  const storedUser: Partial<BrowserUser> = cachedUser || {};
  const userData = !hydrated ? {
    name: "...",
    email: "...",
    tcNo: "...",
    role: "...",
    hastane: "...",
    hastaneAdresi: "...",
    uzmanlik: "...",
    ulke: "Türkiye"
  } : {
      name: storedUser.name || t('drIsimsizFallback') || "Dr. İsimsiz",
      email: storedUser.email || t('emailBulunamadiFallback') || "Email bulunamadı",
      tcNo: storedUser.tc_no || t('tcBulunamadiFallback') || "TC bulunamadı", 
      role: storedUser.role === 'DOCTOR' ? (t('uzmanDoktorUnvani') || 'Uzman Doktor') : (t('doktorUnvani') || "Doktor"),
      hastane: storedUser.hospital || t('hastaneAtanmadiFallback') || "Hastane atanmadı",
      hastaneAdresi: storedUser.city || t('sehirBulunamadiFallback') || "Şehir bilgisi bulunamadı.",
      uzmanlik: storedUser.brans ? (t(storedUser.brans) || storedUser.brans) : (t('belirtilmemisFallback') || "Belirtilmemiş"),
      ulke: t('varsayilanUlke') || "Türkiye"
    };

  return (
    <div className="p-6 md:p-10 space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-32">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <Link href="/doktor">
            <Button variant="ghost" className="mb-2 -ml-4 text-muted-foreground hover:text-primary transition-colors">
              <ChevronLeft size={20} className="mr-1" /> {t('paneleDon') || "Panele Dön"}
            </Button>
          </Link>
          <h1 className="text-3xl md:text-4xl font-black text-foreground flex items-center gap-3">
            <UserCircle className="text-[#5acad0]" size={36} />
            {t('doktorProfiliBaslik') || "Doktor Profili"}
          </h1>
          <p className="text-muted-foreground dark:text-slate-400 font-medium mt-1 transition-colors">
            {t('doktorProfiliAciklama') || "Kişisel kimlik ve kurumsal çalışma detaylarınızı buradan görüntüleyebilirsiniz."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Sol Kart: Ana Profil ve Özet Bilgiler */}
        <div className="lg:col-span-1 rounded-[2.5rem] shadow-lg overflow-hidden bg-card dark:bg-slate-900 p-8 border border-border/50 dark:border-slate-800 flex flex-col items-center text-center relative transition-colors">
          <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-[#5acad0]/20 dark:from-[#5acad0]/10 to-transparent"></div>
          
          <div className="relative mt-4 mb-4">
            <div className="w-34 h-34 rounded-[4rem] bg-primary/10 text-primary flex items-center justify-center">
              <Stethoscope size={60} className="text-[#5acad0]/70 dark:text-[#5acad0]" />
            </div>
            <div className="absolute bottom-1 right-1 bg-emerald-500 w-6 h-6 rounded-full border-4 border-white dark:border-slate-800 z-20"></div>
          </div>

          <h2 className="text-2xl font-bold text-lg line-clamp-1 transition-colors">
            {userData.name === "..." ? t('yukleniyor') || "Yükleniyor..." : userData.name}
          </h2>
          <p className="text-[#5acad0] font-bold text-sm tracking-widest uppercase mb-6">
            {userData.role === "..." ? t('yukleniyor') || "Yükleniyor..." : userData.role}
          </p>

          <div className="w-full space-y-3 mt-auto">
             <div className="flex items-center justify-between bg-primary/10 text-primary p-3.5 rounded-xl border border-slate-100 dark:border-slate-700/50 transition-colors">
               <span className="text-xs font-bold text-muted-foreground dark:text-slate-400 uppercase tracking-wider">{t('profilDurumEtiketi') || "Durum"}</span>
               <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> {t('aktifEtiketi') || "Aktif"}
               </span>
             </div>
             <div className="flex items-center justify-between bg-primary/10 text-primary p-3.5 rounded-xl border border-slate-100 dark:border-slate-700/50 transition-colors">
               <span className="text-xs font-bold text-muted-foreground dark:text-slate-400 uppercase tracking-wider">{t('profilDegerlendirmeEtiketi') || "Değerlendirme"}</span>
               <span className="text-sm font-black text-amber-500 dark:text-amber-400 flex items-center gap-1">
                  4.9 <span className="text-lg leading-none">★</span>
               </span>
             </div>
          </div>
        </div>

        {/* Sağ Alan: Detaylı Bilgiler */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Bölüm 1: Kişisel Bilgiler */}
          <div className="bg-card rounded-[2rem] p-8 border border-border/50 dark:border-slate-800 shadow-sm relative overflow-hidden transition-colors">
            <h3 className="text-xl font-black text-foreground flex items-center gap-2 mb-6 relative z-10 transition-colors">
              <UserCircle className="text-[#5acad0]" /> {t('kisiselBilgiler') || "Kişisel Bilgiler"}
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 relative z-10">
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest flex items-center gap-1.5">
                  <IdCard size={14} /> {t('placeholderTc') || "T.C. Kimlik No"}
                </label>
                <p className="text-sm font-bold text-lg bg-primary/10 p-3.5 rounded-xl border border-slate-100 dark:border-slate-700/50 tracking-wider transition-colors">
                  {userData.tcNo === "..." ? "..." : userData.tcNo.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1 $2 $3 $4")}
                </p>
              </div>
              
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest flex items-center gap-1.5">
                  <Globe size={14} /> {t('sehirUlkeEtiketi') || "Şehir / Ülke"}
                </label>
                <p className="text-sm font-bold text-lg bg-primary/10 p-3.5 rounded-xl border border-slate-100 dark:border-slate-700/50 tracking-wider transition-colors">
                  {userData.hastaneAdresi === "..." ? "..." : `${t(userData.hastaneAdresi) || userData.hastaneAdresi}, ${userData.ulke}`}
                </p>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[11px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest flex items-center gap-1.5">
                  <Mail size={14} /> {t('placeholderEposta') || "E-Posta Adresi"}
                </label>
                <p className="text-sm font-bold text-lg bg-primary/10 p-3.5 rounded-xl border border-slate-100 dark:border-slate-700/50 tracking-wider transition-colors">
                  {userData.email}
                </p>
              </div>
            </div>
          </div>

          {/* Bölüm 2: Kurumsal Bilgiler */}
          <div className="bg-card rounded-[2rem] p-8 border border-border/50 dark:border-slate-800 shadow-sm relative overflow-hidden transition-colors">
            <h3 className="text-xl font-black text-foreground flex items-center gap-2 mb-6 relative z-10 transition-colors">
              <Award className="text-amber-500 dark:text-amber-400" /> {t('kurumsalDetaylarBaslik') || "Kurumsal Detaylar"}
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 relative z-10">
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[11px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest flex items-center gap-1.5">
                  <Building size={14} /> {t('calistigiHastaneEtiketi') || "Çalıştığı Hastane"}
                </label>
                <p className="text-sm font-bold text-lg bg-primary/10 p-3.5 rounded-xl border border-slate-100 dark:border-slate-700/50 tracking-wider transition-colors">
                  {userData.hastane === "..." ? "..." : (t(userData.hastane) || userData.hastane)}
                </p>
              </div>
              
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest flex items-center gap-1.5">
                  <Activity size={14} /> {t('meslekiBilgiler') || "Uzmanlık Alanı"}
                </label>
                <p className="text-sm font-bold text-lg bg-primary/10 p-3.5 rounded-xl border border-slate-100 dark:border-slate-700/50 tracking-wider transition-colors">
                  {userData.uzmanlik}
                </p>
              </div>
              
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest flex items-center gap-1.5">
                  <Clock size={14} /> {t('mesaiSaatleriEtiketi') || "Mesai Saatleri"}
                </label>
                <p className="text-sm font-bold text-lg bg-primary/10 p-3.5 rounded-xl border border-slate-100 dark:border-slate-700/50 tracking-wider transition-colors">
                  {t('haftaIciMesaiSaatleri') || "Hafta İçi: 09:00 - 17:00"}
                </p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}