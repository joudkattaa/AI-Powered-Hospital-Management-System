"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { translations } from "@/lib/translations";

type LanguageContextType = {
  locale: string;
  setLocale: (lang: string) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState("tr"); // اللغة الافتراضية

  useEffect(() => {
    // جلب اللغة المحفوظة سابقاً من المتصفح
    const savedLang = localStorage.getItem("app_lang") || "tr";
    setLocale(savedLang);
    
    // ✨ السحر هنا: تغيير اتجاه الصفحة للعربي ✨
    document.documentElement.dir = savedLang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = savedLang;
  }, []);

  const changeLanguage = (lang: string) => {
    setLocale(lang);
    localStorage.setItem("app_lang", lang);
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  };

  // دالة الترجمة السريعة
  const t = (key: string) => {
    return translations[locale]?.[key] || translations["tr"][key] || key;
  };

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