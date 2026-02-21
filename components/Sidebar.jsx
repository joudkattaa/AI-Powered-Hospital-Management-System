"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation"; 
import { 
  Activity, 
  LogOut, 
  Stethoscope, 
  Building2    
} from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname(); 
  const router = useRouter();
  const isActive = (path) => pathname === path;

  const [doctor, setDoctor] = useState(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        setDoctor(JSON.parse(storedUser));
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("user"); 
    router.push("/auth/giris"); 
  };

  return (
    <aside className="w-20 lg:w-64 bg-white border-r border-slate-200 flex flex-col h-screen sticky top-0 transition-all duration-300 z-50">
      <div className="h-20 flex items-center justify-center lg:justify-start px-6 border-b border-slate-50">
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0 text-white font-bold text-lg">
          M
        </div>
        <span className="hidden lg:block ml-3 text-xl font-bold tracking-tight text-indigo-900">
          MHRS Doktor
        </span>
      </div>
      <nav className="flex-1 py-6 px-3 space-y-2 overflow-y-auto">
        <Link href="/doktor">
          <div className={`flex items-center gap-3 px-3 py-3 rounded-xl cursor-pointer transition-colors ${isActive('/doktor') ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}>
            <Activity size={20} />
            <span className="hidden lg:block font-medium">Ana Sayfa</span>
          </div>
        </Link>
      </nav>
      <div className="p-4 border-t border-slate-100">
         
         <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50/50 border border-slate-100">
            <div className="w-10 h-10 rounded-full bg-white overflow-hidden border border-slate-200 shrink-0">
              <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-primary font-bold border border-slate-200">
              {doctor?.name?.charAt(0)}
              </div>
            </div>
            <div className="hidden lg:block overflow-hidden w-full">
              <p className="text-sm font-bold text-slate-800 truncate" title={doctor?.name}>
                {doctor?.name || "Yükleniyor..."}
              </p>
              
              <div className="flex items-center gap-1 text-xs text-indigo-600 font-medium mt-0.5">
                <Stethoscope size={12} />
                <span className="truncate">{doctor?.brans || "Branş Yok"}</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                <Building2 size={12} />
                <span className="truncate" title={doctor?.hospital}>
                    {doctor?.hospital || "Atama Bekleniyor"}
                </span>
              </div>
            </div>
         </div>
         
         <button 
            onClick={handleLogout}
            className="mt-3 w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-2 text-red-500 hover:bg-red-50 rounded-lg transition"
         >
            <LogOut size={18} />
            <span className="hidden lg:block text-sm font-medium">Çıkış Yap</span>
         </button>
      </div>

    </aside>
  );
}