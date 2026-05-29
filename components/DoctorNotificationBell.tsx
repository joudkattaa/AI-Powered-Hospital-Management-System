"use client";

import { useState, useEffect, useRef } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation"; 
import { useLanguage } from "@/context/LanguageContext";

export default function DoctorNotificationBell() {
  const [mounted, setMounted] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [doctorId, setDoctorId] = useState<number | null>(null);
  
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { t } = useLanguage();

  // Doktor ID'sini LocalStorage'dan çekme
  useEffect(() => {
    setMounted(true);
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const user = JSON.parse(storedUser);
      const role = user.role?.toLowerCase();
      
      if (role === "doktor" || role === "doctor" || user.id) {
        setDoctorId(user.id);
      }
    }
  }, []);

  // Bildirimleri Çekme
  useEffect(() => {
    if (!doctorId) return;

    const fetchNotifications = async () => {
      try {
        const res = await fetch(`/api/doctor-bildirimler?doctor_id=${doctorId}`); 
        if (res.ok) {
          const data = await res.json();
          setNotifications(data);
        }
      } catch (err) {
        console.error("Doktor bildirim hatası:", err);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // 30 saniyede bir yenile
    return () => clearInterval(interval);
  }, [doctorId]);

  // Dışarı tıklayınca kapatma mantığı
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // Bildirimi okundu işaretleme
  const markAsRead = async (id: number) => {
    try {
      await fetch('/api/doctor-bildirimler', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) { console.error(err); }
  };

  // Bildirime tıklayınca yönlendirme yapılması
  const handleNotificationClick = async (notification: any) => {
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }
    setIsOpen(false);

    if (notification.link) {
      router.push(notification.link);
    } else if (notification.title.toLowerCase().includes("randevu")) {
      router.push("/doktor/aktif-randevular"); 
    } else {
      router.push("/doktor/"); 
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  if (!mounted || !doctorId) return null;
  // دالة لترجمة عنوان الإشعار
  const getTranslatedTitle = (title: string) => {
    if (!title) return "";
    if (title.includes("Yeni Randevu Alındı")) return `🗓️ ${t('yeniRandevuAlindiBaslik') || "Yeni Randevu Alındı"}`;
    if (title.includes("Randevu İptali")) return `❌ ${t('randevuIptaliBaslik') || "Randevu İptali"}`;
    return t(title) || title;
  };

  // دالة لترجمة محتوى الإشعار واستخراج المتغيرات
  const getTranslatedMessage = (message: string) => {
    if (!message) return "";

    // 1. حالة حجز موعد جديد
    // النمط: Bir hasta, 2026-05-23 tarihinde saat 09:00 için randevu oluşturdu.
    const yeniRandevuMatch = message.match(/Bir hasta,\s*(.*?)\s*tarihinde saat\s*(.*?)\s*için/);
    if (yeniRandevuMatch) {
      return (t('yeniRandevuMesaji') || "Bir hasta, {{date}} tarihinde saat {{time}} için randevu oluşturdu.")
        .replace('{{date}}', yeniRandevuMatch[1])
        .replace('{{time}}', yeniRandevuMatch[2]);
    }

    // 2. حالة إلغاء الموعد
    // النمط: Sara Hastamız , 2026-05-21 tarihindeki saat 09:30 randevusunu iptal etti...
    const iptalMatch = message.match(/(.*?)\s*Hastamız\s*,\s*(.*?)\s*tarihindeki saat\s*(.*?)\s*randevusunu iptal etti/);
    if (iptalMatch) {
      return (t('randevuIptalMesaji') || "{{name}} adlı hastamız, {{date}} tarihindeki saat {{time}} randevusunu iptal etti.")
        .replace('{{name}}', iptalMatch[1].trim())
        .replace('{{date}}', iptalMatch[2])
        .replace('{{time}}', iptalMatch[3]);
    }

    // إذا لم يتطابق مع أي نمط، حاول ترجمته أو إرجاعه كما هو
    return t(message) || message;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <Button 
        variant="ghost" 
        size="icon" 
        className="relative rounded-xl hover:bg-slate-100" 
        onClick={() => setIsOpen(!isOpen)}
      >
        <Bell className="h-6 w-6 text-slate-500" />
        {unreadCount > 0 && (
          /* دعم اليمين لليسار للنقطة الحمراء + تغيير لون الحدود لتناسب الخلفية الديناميكية */
          <span className="absolute top-1 right-1 rtl:left-1 rtl:right-auto flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white border-2 border-background shadow-sm animate-bounce">
            {unreadCount}
          </span>
        )}
      </Button>

      {isOpen && (
        /* دعم اليمين لليسار + استخدام bg-card و border-border للتأقلم التلقائي مع الوضع الليلي */
        <div className="absolute right-0 rtl:left-0 rtl:right-auto mt-3 w-80 bg-card text-card-foreground rounded-2xl shadow-2xl border border-border z-[999] overflow-hidden transition-all animate-in fade-in slide-in-from-top-2 duration-200">
          
          {/* ترويسة الإشعارات (Header) */}
          <div className="p-4 bg-muted/40 border-b border-border flex justify-between items-center">
            <h3 className="font-black text-foreground text-sm">
              {t('doktorBildirimleriBaslik') || "Doktor Bildirimleri"}
            </h3>
            {unreadCount > 0 && (
              <span className="text-[10px] bg-emerald-500 text-white px-2 py-0.5 rounded-full uppercase font-black tracking-wider shadow-sm">
                {t('yeniEtiketi') || "Yeni"}
              </span>
            )}
          </div>
          
          {/* محتوى الإشعارات */}
          <div className="max-h-80 overflow-y-auto custom-scrollbar">
            {notifications.length === 0 ? (
              <div className="p-10 text-center text-muted-foreground text-xs font-bold italic">
                {t('bildirimYokMsg') || "Bildirim yok"}
              </div>
            ) : (
              notifications.map((n) => (
                <div 
                  key={n.id} 
                  onClick={() => handleNotificationClick(n)}
                  /* إذا كان الإشعار غير مقروء، نعطيه خلفية شفافة من اللون الأساسي (bg-primary/5) ليتناسب مع أي وضع */
                  className={`p-4 border-b border-border cursor-pointer hover:bg-muted/50 transition-all ${
                    !n.is_read ? 'bg-primary/5' : 'opacity-70'
                  }`}
                >
                  <h4 className="text-xs font-black text-foreground mb-1">
                    {getTranslatedTitle(n.title)}
                  </h4>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                    {getTranslatedMessage(n.message)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}