"use client";

import { useState, useEffect, useRef } from "react";
import { Bell, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/context/LanguageContext"; // إضافة الترجمة

export default function NotificationBell() {
  const [mounted, setMounted] = useState(false); // لحل مشكلة Next.js Hydration
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [patientId, setPatientId] = useState<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { t } = useLanguage(); // تهيئة دالة الترجمة

  useEffect(() => {
    setMounted(true); // تأكيد أن المكون اشتغل في المتصفح
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const user = JSON.parse(storedUser);
      // فحص مرن للـ Role (يقبل كل الاحتمالات)
      const role = user.role?.toLowerCase();
      if (role === "hasta" || role === "patient" || user.id) {
        setPatientId(user.id);
      }
    }
  }, []);

  useEffect(() => {
    if (!patientId) return;

    const fetchNotifications = async () => {
      try {
        const res = await fetch(`/api/bildirimler?patient_id=${patientId}`);
        if (res.ok) {
          const data = await res.json();
          setNotifications(data);
        }
      } catch (err) {
        console.error("Bildirim hatası:", err);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // تحديث كل 30 ثانية
    return () => clearInterval(interval);
  }, [patientId]);

  // إغلاق القائمة عند الضغط خارجها
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const markAsRead = async (id: number) => {
    try {
      await fetch('/api/bildirimler', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) { console.error(err); }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  // إذا لم يتم تحميل المكون بعد في المتصفح، لا تعرضي شيئاً (تجنباً للأخطاء)
  if (!mounted || !patientId) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      <Button 
        variant="ghost" 
        size="icon" 
        className="relative rounded-xl hover:bg-slate-100"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Bell className="h-6 w-6 text-slate-600" />
        {unreadCount > 0 && (
          /* دعم اليمين لليسار لفقاعة التنبيهات rtl:left-1 rtl:right-auto */
          <span className="absolute top-1 right-1 rtl:left-1 rtl:right-auto flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white border-2 border-white shadow-sm animate-bounce">
            {unreadCount}
          </span>
        )}
      </Button>

      {isOpen && (
        /* دعم اليمين لليسار للقائمة المنسدلة rtl:left-0 rtl:right-auto */
        <div className="absolute right-0 rtl:left-0 rtl:right-auto mt-3 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 z-[999] overflow-hidden">
          <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-black text-slate-800 text-sm">{t('bildirimlerBaslik') || "Bildirimler"}</h3>
            {unreadCount > 0 && <span className="text-[10px] bg-emerald-500 text-white px-2 py-0.5 rounded-full uppercase">{t('yeniEtiketi') || "Yeni"}</span>}
          </div>
          
          <div className="max-h-80 overflow-y-auto custom-scrollbar">
            {notifications.length === 0 ? (
              <div className="p-10 text-center text-slate-400 text-xs font-bold">{t('bildirimYok') || "Bildirim yok"}</div>
            ) : (
              notifications.map((n) => (
                <div 
                  key={n.id} 
                  onClick={() => markAsRead(n.id)}
                  className={`p-4 border-b border-slate-50 cursor-pointer hover:bg-slate-50 transition-all ${!n.is_read ? 'bg-emerald-50/20' : 'opacity-60'}`}
                >
                  <h4 className="text-xs font-black text-slate-900 mb-1">{t(n.title) || n.title}</h4>
                  <p className="text-[11px] text-slate-500 line-clamp-2">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}