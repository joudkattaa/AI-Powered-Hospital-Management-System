"use client";

import React, { createContext, useContext, useCallback, useEffect, useSyncExternalStore } from "react";
import { translations } from "@/lib/translations";

type LanguageContextType = {
  locale: string;
  setLocale: (lang: string) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const languageEvent = 'hospital-language-change';
const subscribeLanguage = (notify: () => void) => {
  window.addEventListener(languageEvent, notify);
  return () => window.removeEventListener(languageEvent, notify);
};
const readLanguage = () => localStorage.getItem('app_lang') || 'tr';
const serverLanguage = () => 'tr';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore(subscribeLanguage, readLanguage, serverLanguage);

  useEffect(() => {
    // جلب اللغة المحفوظة سابقاً من المتصفح
    const savedLang = locale;
    
    // ✨ السحر هنا: تغيير اتجاه الصفحة للعربي ✨
    document.documentElement.dir = savedLang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = savedLang;
  }, [locale]);

  const changeLanguage = (lang: string) => {
    localStorage.setItem("app_lang", lang);
    window.dispatchEvent(new Event(languageEvent));
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  };

  // دالة الترجمة السريعة
  const t = useCallback((key: string) => {
    return translations[locale]?.[key] || translations["tr"][key] || key;
  }, [locale]);

  return (
    <LanguageContext.Provider value={{ locale, setLocale: changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
};
