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

export function LanguageSwitcher() {
 
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="p-2.5 rounded-full border border-border bg-card hover:bg-muted text-muted-foreground transition-all duration-300 shadow-sm">
          <Globe className="h-5 w-5" />
          <span className="sr-only">Dil Seçimi</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-white">
        <DropdownMenuItem onClick={() => console.log("Türkçe seçildi")}>
          🇹🇷 Türkçe
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => console.log("English selected")}>
          🇬🇧 English
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => console.log("العربية تم اختيارها")} className="flex justify-end">
          العربية 🇸🇦
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}