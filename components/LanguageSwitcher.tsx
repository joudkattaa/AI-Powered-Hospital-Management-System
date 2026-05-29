"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Globe } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export function LanguageSwitcher() {
  const { setLocale, t } = useLanguage();

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        {/* تم تحديث ألوان الزر ليتفاعل مع لون التركواز الأساسي عند التمرير */}
        <Button 
          variant="ghost" 
          size="icon" 
          className="p-2.5 rounded-full border border-border bg-card hover:bg-primary/10 hover:text-primary hover:border-primary/50 text-muted-foreground transition-all duration-300 shadow-sm"
        >
          <Globe className="h-5 w-5" />
          <span className="sr-only">{t('dil') || "Dil"}</span>
        </Button>
      </DropdownMenuTrigger>
      
      {/* استبدال bg-white بـ bg-popover ليتوافق مع الوضع الليلي بشكل تلقائي */}
      <DropdownMenuContent align="end" className="bg-popover text-popover-foreground border-border min-w-[160px] shadow-lg rounded-xl p-1">
        
        <DropdownMenuItem 
          onClick={() => setLocale("tr")} 
          className="cursor-pointer font-bold focus:bg-primary/10 focus:text-primary transition-colors rounded-lg py-2"
        >
          <span className="mr-2 text-lg">🇹🇷</span> Türkçe
        </DropdownMenuItem>
        
        <DropdownMenuItem 
          onClick={() => setLocale("en")} 
          className="cursor-pointer font-bold focus:bg-primary/10 focus:text-primary transition-colors rounded-lg py-2"
        >
          <span className="mr-2 text-lg">🇬🇧</span> English
        </DropdownMenuItem>
        
        {/* ترتيب العناصر للعربية بشكل متناسق */}
        <DropdownMenuItem 
          onClick={() => setLocale("ar")} 
          className="flex justify-between items-center cursor-pointer font-bold focus:bg-primary/10 focus:text-primary transition-colors rounded-lg py-2"
        >
          <span>العربية</span>
          <span className="text-lg">🇸🇦</span>
        </DropdownMenuItem>

      </DropdownMenuContent>
    </DropdownMenu>
  );
}