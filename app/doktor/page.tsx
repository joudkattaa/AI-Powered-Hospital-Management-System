"use client";

import { useState, useEffect } from "react";
import { jsPDF } from "jspdf";
import Link from "next/link";
import { 
  CalendarDays, Search, CheckCircle2, ClipboardList, 
  User, Activity, ChevronRight, Stethoscope, Clock, FileText, UserCircle,
  Sparkles,
  Languages,
  Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/context/LanguageContext";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"; 

export default function DoktorPaneli() {
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [aiOzetGoster, setAiOzetGoster] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [muayeneNotu, setMuayeneNotu] = useState("");
  const [userName, setUserName] = useState("");
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [cevrilmisNot, setCevrilmisNot] = useState("");
  const [ceviriYapiliyor, setCeviriYapiliyor] = useState(false);
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const activeDoctorName = user.name || "Uzman Doktor"; // اسم افتراضي احترافي بدل Anas
  const { t ,locale} = useLanguage();
  // حالات الترجمة الخاصة بالنافذة المنبثقة في الصفحة الأساسية
const [anaSayfaCevrilmisOzet, setAnaSayfaCevrilmisOzet] = useState("");
const [anaSayfaCeviriliyor, setAnaSayfaCeviriliyor] = useState(false);
// --- İstatistik ve Dinamik Hesaplamalar ---
  const bekleyenHastalar = appointments.filter(a => a.durum === 'Bekliyor');
  const tamamlananHastalar = appointments.filter(a => a.durum === 'Tamamlandı');
  
  // ترتيب المواعيد المنتظرة لجلب أقرب ساعة، وإذا لم يوجد نضع "--:--"
  const siradakiRandevu = [...bekleyenHastalar].sort((a, b) => a.saat.localeCompare(b.saat))[0];
  const siradakiSaat = siradakiRandevu ? siradakiRandevu.saat : "--:--";

const anaSayfaOzetiCevir = async () => {
  if (!aiOzetGoster?.ai_ozet) return;
  
  setAnaSayfaCeviriliyor(true);
  try {
    const response = await fetch('/api/ai-ceviri', { 
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        metin: aiOzetGoster.ai_ozet,
        dil: locale // نأخذ لغة البرنامج الحالية
      }), 
    });
    
    const data = await response.json();

    if (response.ok) {
      setAnaSayfaCevrilmisOzet(data.ceviri); 
    } else {
      alert(data.error || t('hataCeviriSirasinda') || "Çeviri sırasında bir hata oluştu.");
    }
    
  } catch (error) {
    console.error("Sunucu Hatası:", error);
    alert(t('hataSunucuBaglanti') || "Sunucuya bağlanılamadı.");
  } finally {
    setAnaSayfaCeviriliyor(false);
  }
};
  
const pdfIndir = (randevu: any) => {
  const doc = new jsPDF();
  const cleanText = (text: string) => {
    return text ? text.replace(/\*\*/g, '')
              .replace(/Doktor Adi\/Soyadi:.*/gi, '')
              .replace(/Tarih:.*/gi, '')
              .replace(/Imza:.*/gi, '')
              .replace(/ğ/g, 'g').replace(/Ğ/g, 'G')
              .replace(/ü/g, 'u').replace(/Ü/g, 'U')
              .replace(/ş/g, 's').replace(/Ş/g, 'S')
              .replace(/ı/g, 'i').replace(/İ/g, 'I')
              .replace(/ö/g, 'o').replace(/Ö/g, 'O')
              .replace(/ç/g, 'c').replace(/Ç/g, 'C') 
              .trim() : "";
  };

  // --- Tasarım Şablonu ---
  doc.setFillColor(45, 55, 72); 
  doc.rect(0, 0, 210, 50, 'F'); 
  doc.setDrawColor(212, 175, 55);
  doc.setLineWidth(1.5);
  doc.line(0, 50, 210, 50);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("AI-HEALTH CONNECT", 20, 25);
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  // إزالة الترجمة وتثبيت النص التركي
  doc.text("AKILLI HASTANE YONETIM SISTEMI | HIZLI RAPOR", 20, 35);

  // Randevu Bilgileri
  doc.setFillColor(245, 247, 250);
  doc.roundedRect(15, 60, 180, 30, 3, 3, 'F');
  doc.setTextColor(45, 55, 72);
  doc.setFontSize(10);
  doc.text(`Hasta: ${cleanText(randevu.hasta)}`, 25, 72);
  doc.text(`Tarih: ${randevu.tarih} | Saat: ${randevu.saat}`, 25, 82);

  // 🌟 الإضافة الجديدة: طباعة حالة الطوارئ باللون الأحمر في الـ PDF
  if (randevu.urgency === 'Yüksek') {
    doc.setTextColor(220, 38, 38); // تغيير لون الخط إلى الأحمر
    doc.setFont("helvetica", "bold");
    doc.text("DURUM: ACIL VAKA", 145, 77); // طباعتها على يمين البطاقة
    
    // إعادة اللون والخط الطبيعي لباقي التقرير حتى لا يتأثر
    doc.setTextColor(45, 55, 72);
    doc.setFont("helvetica", "normal");
  }
  // Rapor İçeriği
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("MUAYENE SONUCU", 20, 105);
  doc.line(20, 108, 190, 108);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  const splitText = doc.splitTextToSize(
    cleanText(randevu.doktor_notu || randevu.muayeneNotu || "Rapor bulunmamaktadir."), 
    170
  );
  doc.text(splitText, 20, 120, { lineHeightFactor: 1.5 });

  // Elektronik İmza
  const footerY = 260;
  doc.setDrawColor(200, 200, 200);
  doc.line(145, footerY + 2, 185, footerY + 2);
  doc.setFont("helvetica", "bold");
  
  // تأكد من أن activeDoctorName معرفة في الكود الخاص بك، أو استبدلها بـ randevu.doktor
  doc.text(`Dr. ${cleanText(activeDoctorName)}`, 150, footerY + 8);
  
  doc.setFont("times", "italic");
  doc.text("Elektronik Imza", 153, footerY + 13);
  doc.setFont("courier", "normal");
  doc.setFontSize(6);
  doc.text(`AUTH-ID: ${Math.random().toString(36).substring(7).toUpperCase()}`, 155, footerY + 17);

  // استخدام cleanText لاسم المريض في اسم الملف لضمان عدم وجود مشاكل في التحميل
  const rawPdfFilename = "Rapor";
  doc.save(`${rawPdfFilename}_${cleanText(randevu.hasta || "Hasta")}.pdf`);
};

const aiIleCevir = async () => {
  if (!selectedAppointment?.notes) return;
  
  setCeviriYapiliyor(true);
  try {
    const response = await fetch('/api/ai-ceviri', { 
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // 👇 التعديل هنا: أضفنا dil: locale لإرسال لغة البرنامج
      body: JSON.stringify({ 
        metin: selectedAppointment.notes,
        dil: locale 
      }), 
    });
    
    const data = await response.json();

    if (response.ok) {
      setCevrilmisNot(data.ceviri); 
    } else {
      alert(data.error || t('hataCeviriSirasinda') || "Çeviri sırasında bir hata oluştu.");
    }
    
  } catch (error) {
    console.error("Sunucu Hatası:", error);
    alert(t('hataSunucuBaglanti') || "Sunucuya bağlanılamadı.");
  } finally {
    setCeviriYapiliyor(false);
  }
};

const aiIleGelistir = async () => {
  if (!muayeneNotu.trim()) {
    alert(t('uyariKisaNotGir') || "Lütfen önce kısa notlar girin.");
    return;
  }

  setIsAiGenerating(true);
  try {
    const res = await fetch('/api/ai-rapor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notlar: muayeneNotu })
    });

    if (res.ok) {
      const data = await res.json();
      setMuayeneNotu(data.rapor); 
    } else {
      alert(t('hataAiRaporu') || "AI raporu oluşturulamadı.");
    }
  } catch (error) {
    console.error("AI Hatası:", error);
  } finally {
    setIsAiGenerating(false);
  }
};

useEffect(() => {
  const storedUser = localStorage.getItem("user");
  if (storedUser) {
    const user = JSON.parse(storedUser);
    setUserName(user.name);

    const fetchRandevular = async () => {
      try {
        const res = await fetch(`/api/doktor-randevu-listesi?doktor_id=${user.id}`, {
          cache: 'no-store' 
        });
        
        if (res.ok) {
          const data = await res.json();
          console.log("API'den Gelen Veri:", data); 
          setAppointments(data);
        }
      } catch (error) {
        console.error("Randevular çekilemedi:", error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchRandevular();
  } else {
    setIsLoading(false);
  }
}, []);

const updateStatus = async (id: number, newStatus: string, note = "") => {
  try {
    const res = await fetch('/api/randevu-guncelle', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id, durum: newStatus, not: note })
    });

    if (res.ok) {
      setAppointments(prev => prev.map(app => 
        app.id === id ? { ...app, durum: newStatus, doktor_notu: note } : app
      ));
      setSelectedAppointment(null);
      setMuayeneNotu(""); 
    }
  } catch (error) {
    console.error("Durum güncellenemedi:", error);
    alert(t('hataDurumGuncelleme') || "Bir hata oluştu.");
  }
};

// تحديد لغة العرض للتواريخ بناءً على الترجمة الحالية
const isArabic = t('kapat') === 'إغلاق'; 
const isEnglish = t('kapat') === 'Close';
const yerelDilKodu = isArabic ? 'ar-EG' : isEnglish ? 'en-US' : 'tr-TR';

const bugununTarihi = new Intl.DateTimeFormat(yerelDilKodu, {
  day: 'numeric', month: 'long', year: 'numeric', weekday: 'long'
}).format(new Date());

const getInitials = (name: string) => {
  if (!name) return "H";
  return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
};

  return (
    <div className="p-6 md:p-10 space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-32">
      
      {/* 1. Welcome Section  */}
<div className="relative overflow-hidden bg-card p-8 md:p-10 rounded-[2.5rem] border border-border shadow-lg flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8 group transition-colors">
   <div className="absolute -top-24 -right-24 w-96 h-96 bg-primary opacity-10 rounded-full blur-3xl group-hover:opacity-20 transition-opacity duration-700 pointer-events-none"></div>
   
   <div className="relative z-10">
      <h1 className="text-3xl md:text-4xl font-black text-foreground mb-3 tracking-tight">
        {t('iyiCalismalar') || "İyi Çalışmalar,"} <span className="text-primary drop-shadow-sm">Dr. {userName.split(' ')[0] || t('hocamFallback') || "Hocam"}</span>
      </h1>
      <p className="text-muted-foreground text-sm font-medium flex items-center gap-2 bg-muted/50 w-fit px-4 py-2 rounded-full border border-border backdrop-blur-sm">
        <CalendarDays size={16} className="text-primary"/> {bugununTarihi}
      </p>
   </div>

   {/* Hızlı Erişim Butonları (Quick Actions) */}
   <div className="relative z-10 flex flex-wrap gap-3 w-full lg:w-auto">
      <Link href="/doktor/saatlerim" className="flex-1 lg:flex-none">
        <Button className="w-full h-14 px-6 rounded-2xl bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground font-bold shadow-none hover:shadow-xl hover:shadow-primary/25 transition-all gap-2 group/btn border border-primary/20 hover:border-transparent">
          <Clock size={20} className="group-hover/btn:animate-pulse" /> 
          {t('saatYonetimi') || "Saat Yönetimi"}
        </Button>
      </Link>
      
      <Link href="/doktor/profil" className="flex-1 lg:flex-none">
        <Button variant="outline" className="w-full h-14 px-6 rounded-2xl border-border bg-background hover:bg-accent text-foreground font-bold shadow-sm transition-all gap-2">
          <UserCircle size={20} className="text-muted-foreground" /> 
          {t('profilim') || "Profilim"}
        </Button>
      </Link>
   </div>
</div>

      {/* 2. İstatistik Kartları (Stat Cards) */}
<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
  <Card className="p-6 rounded-3xl border-border bg-card shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <User size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
              {t('bekleyenHasta') || "Bekleyen Hasta"}
            </p>
            <p className="text-2xl font-black text-foreground text-center md:text-center">
              {isLoading ? "..." : bekleyenHastalar.length}
            </p>
          </div>
        </Card>

        {/* Tamamlanan (المرضى المكتملين) */}
        <Card className="p-6 rounded-3xl border-border bg-card shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <CheckCircle2 size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
              {t('tamamlanan') || "Tamamlanan"}
            </p>
            <p className="text-2xl font-black text-foreground text-center md:text-center">
              {isLoading ? "..." : tamamlananHastalar.length}
            </p>
          </div>
        </Card>

        {/* Sıradaki Randevu (أقرب موعد) */}
        <Card className="p-6 rounded-3xl border-border bg-card shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <Activity size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
              {t('siradakiRandevu') || "Sıradaki Randevu"}
            </p>
            <p className="text-2xl font-black text-foreground text-center md:text-center">
              {isLoading ? "..." : siradakiSaat}
            </p>
          </div>
        </Card>
</div>

      {/* 3. Günlük Hasta Listesi (Vizite Listesi) */}
<Card className="rounded-[2.5rem] border-border shadow-lg overflow-hidden bg-card transition-colors">
  <div className="p-8 border-b border-border flex flex-col sm:flex-row justify-between items-center gap-4">
     <div>
       <h2 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-3">
         {t('gunlukViziteListesi') || "Günlük Vizite Listesi"}
       </h2>
       <p className="text-sm text-muted-foreground font-medium mt-1">
         {t('gunlukViziteAciklama') || "Bugün için planlanan muayeneleriniz."}
       </p>
     </div>
     <div className="flex gap-3 w-full sm:w-auto">
        <div className="relative w-full sm:w-64">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input 
            type="text" 
            placeholder={t('placeholderHastaAra') || "Hasta Ara..."} 
            className="w-full h-12 pl-12 pr-4 bg-background border border-input text-foreground rounded-2xl text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all placeholder:text-muted-foreground font-medium"
          />
        </div>
     </div>
  </div>

  <div className="overflow-x-auto p-4 md:p-8 pt-0 bg-card min-h-[300px]">
    {isLoading ? (
        <div className="flex flex-col items-center justify-center h-full pt-10 text-muted-foreground">
           <Activity size={40} className="animate-pulse text-primary/50 mb-4" />
           <p className="font-bold">{t('randevularYukleniyor') || "Randevular yükleniyor..."}</p>
        </div>
    ) : appointments.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full pt-10 text-center">
           <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
             <FileText size={40} className="text-muted-foreground opacity-50" />
           </div>
           <h3 className="text-xl font-black text-foreground mb-2">
             {t('henuzRandevuYokBaslik') || "Henüz Randevunuz Yok"}
           </h3>
           <p className="text-muted-foreground font-medium max-w-sm mb-6">
             {t('henuzRandevuYokAciklama') || "Bugün için planlanmış bir randevunuz bulunmamaktadır. Hastaların size ulaşabilmesi için çalışma saatlerinizi belirlediğinizden emin olun."}
           </p>
           <Link href="/doktor/saatlerim">
             <Button className="h-12 px-6 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-md shadow-primary/20 gap-2">
               <Clock size={18} /> {t('calismaSaatleriniYonet') || "Çalışma Saatlerini Yönet"}
             </Button>
           </Link>
        </div>
    ) : (
      <table className="w-full border-separate border-spacing-y-3">
        <thead>
          <tr className="text-muted-foreground text-[10px] font-black uppercase tracking-[3px] text-left">
            <th className="px-6 pb-2">{t('tabloZaman') || "Zaman"}</th>
            <th className="px-6 pb-2">{t('tabloHastaProfili') || "Hasta Profili"}</th>
            <th className="px-6 pb-2">{t('tabloDurum') || "Durum"}</th>
            <th className="px-6 pb-2 text-right">{t('tabloIslem') || "İşlem"}</th>
          </tr>
        </thead>
        <tbody>
          {appointments
            // 1. أولاً: نقوم بفلترة مواعيد اليوم فقط (هذا الكود كان موجوداً لديكِ)
            .filter((app: any) => {
              const today = new Date();
              const yyyy = today.getFullYear();
              const mm = String(today.getMonth() + 1).padStart(2, '0');
              const dd = String(today.getDate()).padStart(2, '0');
              const bugunKesin = `${yyyy}-${mm}-${dd}`;

              if (app.tarih !== bugunKesin) return false;

              const currentStatus = (app.durum || "").toLowerCase();
              if (currentStatus.includes('tamamland') || currentStatus.includes('i̇çeride')) return true;

              if (app.saat && currentStatus.includes('bekliyor')) {
                const [randevuSaati, randevuDakikasi] = app.saat.split(':').map(Number);
                const suAn = new Date();
                const suAnkiDakikaToplam = suAn.getHours() * 60 + suAn.getMinutes();
                const randevuDakikaToplam = randevuSaati * 60 + randevuDakikasi;
                const gecenSure = suAnkiDakikaToplam - randevuDakikaToplam;

                if (gecenSure > 60) return false;
              }

              return true; 
            })
            // 🌟 2. ثانياً: الترتيب الذكي (العاجل وكبار السن أولاً) - هذا ما أضفناه
            .sort((a: any, b: any) => {
              const acilA = a.urgency === 'Yüksek' ? 1 : 0;
              const acilB = b.urgency === 'Yüksek' ? 1 : 0;
              if (acilA !== acilB) return acilB - acilA;

              const yasA = a.yas >= 65 ? 1 : 0;
              const yasB = b.yas >= 65 ? 1 : 0;
              if (yasA !== yasB) return yasB - yasA;

              return a.saat?.localeCompare(b.saat);
            })
            // 3. ثالثاً: عرض الكروت مع الشارات
            .map((app: any) => (
              <tr key={app.id} className={`bg-muted/30 hover:bg-muted/80 transition-all rounded-3xl group ${app.urgency === 'Yüksek' ? 'border-l-4 border-l-red-500' : ''}`}>
                <td className="px-6 py-5 font-black text-foreground tabular-nums text-lg rounded-l-3xl">
                  <div className="flex flex-col"> 
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${app.urgency === 'Yüksek' ? 'bg-red-500 animate-pulse' : 'bg-primary'}`}></div>
                      <p className="text-lg font-black text-foreground leading-none">{app.saat}</p>
                    </div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1 ml-4">
                      {app.tarih}
                    </p>
                  </div>
                </td>
                
                <td className="px-6 py-5">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black shadow-md ${
                      app.urgency === 'Yüksek' ? 'bg-red-500 text-white shadow-red-500/20' : 'bg-primary text-primary-foreground shadow-primary/20'
                    }`}>
                      {getInitials(app.hasta)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-foreground text-base">{app.hasta}</p>
                        
                        {/* شارة العاجل */}
                        {app.urgency === 'Yüksek' && (
                          <span className="bg-red-500/10 text-red-600 text-[9px] px-2 py-0.5 rounded-full font-black animate-bounce shrink-0">
                            {t('acilEtiketi') || "ACİL"}
                          </span>
                        )}

                        {/* 🌟 شارة كبار السن */}
                        {app.yas >= 65 && (
                          <span className="bg-purple-500/10 text-purple-600 border border-purple-200 dark:border-purple-800/30 text-[9px] px-2 py-0.5 rounded-full font-black shrink-0">
                            65+ {t('oncelikli') || "ÖNCELİKLİ"}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">
                        {t('poliklinikKisa') || "Pol"}: {t(app.poliklinik) || app.poliklinik || t('varsayilanPoliklinik') || 'Poliklinik'}
                        {/* يمكنك عرض العمر هنا أيضاً إذا أردت: | Yaş: {app.yas} */}
                      </p>
                    </div>
                  </div>
                </td>
                
                <td className="px-6 py-5">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-3 w-3">
                        {app.durum === 'İçeride' && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
                        <span className={`relative inline-flex rounded-full h-3 w-3 ${
                          app.durum === 'İçeride' ? 'bg-emerald-500' : app.durum === 'Bekliyor' ? 'bg-amber-400' : 'bg-muted-foreground'
                        }`}></span>
                      </span>
                      <span className={`text-xs font-bold uppercase tracking-wider ${
                        app.durum === 'İçeride' ? 'text-emerald-600 dark:text-emerald-400' : app.durum === 'Bekliyor' ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'
                      }`}>
                        {t(app.durum) || app.durum}
                      </span>
                    </div>
                  </div>
                </td>

                <td className="px-6 py-5 text-right rounded-r-3xl">
                  <div className="flex items-center justify-end gap-2">
                    <Button 
                      variant="outline"
                      size="sm"
                      className="rounded-xl border-dashed border-primary/50 text-primary hover:bg-primary/5 h-10 px-3 transition-all hover:scale-105"
                      onClick={() => setAiOzetGoster(app)} 
                    >
                      <Sparkles size={14} className="mr-1 text-amber-500" />
                      {t('tahlillerOzeti') || "Tahliller Özeti"}
                    </Button>

                    <Button 
                      onClick={() => {
                        setSelectedAppointment(app);
                        setMuayeneNotu(app.durum === 'Tamamlandı' ? (app.doktor_notu || "") : "");
                      }}
                      className={`rounded-2xl font-bold h-10 px-5 shadow-none transition-all ${
                        app.durum === 'Tamamlandı' 
                        ? 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground' 
                        : app.urgency === 'Yüksek'
                        ? 'bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-500/20'
                        : 'bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground group-hover:shadow-lg group-hover:shadow-primary/20'
                      }`}
                    >
                      {app.durum === 'Tamamlandı' ? (t('goruntule') || 'Görüntüle') : (t('muayeneyeAl') || 'Muayeneye Al')}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    )}
  </div>
</Card>   
      
{/* Muayene Paneli (Muayene Modalı) */}
<Dialog open={!!selectedAppointment} onOpenChange={(isOpen) => { if (!isOpen) setSelectedAppointment(null); }}>
  {selectedAppointment && (
    <DialogContent className="sm:max-w-[550px] rounded-[2rem] p-0 overflow-hidden border-border shadow-2xl bg-card max-h-[90vh] flex flex-col">
      
      {/* 1. HEADER (Üst Kısım - Sabit) */}
      <div className="bg-primary p-6 text-primary-foreground relative overflow-hidden shrink-0">
        <Stethoscope size={100} className="absolute -right-6 -bottom-6 text-primary-foreground opacity-10 rotate-12" />
        <DialogTitle className="text-xl font-black mb-1 flex items-center gap-3 relative z-10 text-white">
          <Activity size={24} /> {t('muayenePaneliBaslik') || "Muayene Paneli"}
        </DialogTitle>
        <p className="opacity-90 text-sm font-medium tracking-wide relative z-10 text-white">
          <span className="opacity-70">{t('pdfHasta') || "Hasta"}:</span> <span className="font-bold">{selectedAppointment.hasta}</span> 
          <span className="mx-2 opacity-50">•</span> 
          <span className="opacity-70">{selectedAppointment.saat}</span>
        </p>
      </div>
      
      {/* 2. BODY (İçerik Alanı - Kaydırılabilir) */}
      <div className="p-6 space-y-5 bg-background overflow-y-auto custom-scrollbar flex-1">
        
        {/* Hasta Şikayeti ve Çeviri Alanı */}
        {selectedAppointment.notes ? (
          <div className="bg-blue-50/50 border border-blue-200 rounded-2xl p-4 shadow-sm">
            <div className="flex justify-between items-center mb-3">
              <label className="text-[11px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2">
                <FileText size={16} /> {t('hastaninSikayeti') || "Hastanın Şikayeti"}
              </label>
              
              {/* ✨ Tıbbi Çeviri Butonu ✨ */}
              <Button 
                onClick={aiIleCevir}
                disabled={ceviriYapiliyor}
                className="h-7 rounded-full bg-blue-600 text-white hover:bg-blue-700 text-[10px] font-bold px-3 flex items-center gap-1 shadow-md transition-all"
              >
                <Languages size={12} />
                {ceviriYapiliyor ? (t('cevriliyor') || 'Çevriliyor...') : (t('tibbiCeviri') || 'Tıbbi Çeviri')}
              </Button>
            </div>

            <div className="space-y-2">
              {cevrilmisNot && (
                <div className="bg-emerald-50 border-l-4 border-emerald-500 p-3 rounded-r-xl text-emerald-900 text-sm font-semibold mb-3">
                  <span className="block text-[10px] uppercase text-emerald-600 mb-1 font-black">{t('turkceCeviriEtiketi') || "Türkçe Çeviri:"}</span>
                  {cevrilmisNot}
                </div>
              )}
              <p className="text-blue-900 font-medium text-sm leading-relaxed whitespace-pre-wrap opacity-80">
                <span className="block text-[10px] uppercase text-blue-500 mb-1 font-black">{t('orijinalMetinEtiketi') || "Orijinal Metin:"}</span>
                {selectedAppointment.notes}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-muted border border-border rounded-2xl p-4 text-muted-foreground font-medium text-center text-xs">
            {t('hataSikayetNotuYok') || "Hasta muayene öncesi herhangi bir şikayet notu eklemedi."}
          </div>
        )}

        {/* Doktor Notları Alanı */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-black uppercase text-muted-foreground tracking-widest flex items-center gap-2">
              <ClipboardList size={16} className="text-[#5acad0]"/> {t('doktorNotlari') || "Doktor Notları"}
            </label>
            
            {/* ✨ Yapay Zeka Rapor Geliştirme Butonu */}
            <Button 
              type="button"
              onClick={aiIleGelistir} 
              disabled={isAiGenerating || !muayeneNotu}
              variant="outline"
              className="h-8 text-xs font-bold border-amber-300 text-amber-600 hover:bg-amber-50 hover:text-amber-700 rounded-lg flex items-center gap-1.5 transition-all"
            >
              {isAiGenerating ? <Activity size={14} className="animate-spin" /> : <Sparkles size={14} />}
              {isAiGenerating ? (t('yaziliyor') || "Yazılıyor...") : (t('aiIleGelistir') || "AI ile Geliştir")}
            </Button>
          </div>

          <textarea 
            className="w-full min-h-[120px] bg-muted border-2 border-border rounded-2xl p-4 text-sm focus:border-[#5acad0] focus:ring-4 ring-[#5acad0]/10 outline-none transition-all resize-y text-foreground leading-relaxed placeholder:text-muted-foreground font-medium custom-scrollbar"
            placeholder={t('placeholderDoktorNotuTextarea') || "Anahtar kelimeleri girin (örn: baş ağrısı, parol, 2 gün istirahat) ve AI butonuna tıklayın..."}
            value={muayeneNotu}
            onChange={(e) => setMuayeneNotu(e.target.value)}
          ></textarea>
        </div>
      </div>
      
      {/* 3. FOOTER (Aksiyon Butonları - Sabit) */}
      <div className="p-4 bg-background border-t border-border/50 flex flex-wrap-reverse sm:flex-nowrap justify-end gap-3 shrink-0 relative z-10">
        
        <Button 
          variant="outline"
          onClick={() => setSelectedAppointment(null)} 
          className="h-11 px-5 rounded-xl font-bold text-muted-foreground border-border whitespace-nowrap flex-1 sm:flex-none"
        >
          {t('kapat') || "Kapat"}
        </Button>

        <Button 
          onClick={() => pdfIndir(selectedAppointment)}
          disabled={!(selectedAppointment?.doktor_notu || selectedAppointment?.muayeneNotu)} 
          className="h-11 px-5 rounded-xl font-bold bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center gap-2 transition-all whitespace-nowrap shadow-sm flex-1 sm:flex-none"
        >
          <Download size={18} /> {t('raporPdfButon') || "Rapor PDF"}
        </Button>

        <Button 
          onClick={() => updateStatus(selectedAppointment.id, 'Tamamlandı', muayeneNotu)} 
          className="h-11 px-6 rounded-xl font-bold bg-[#5acad0] hover:bg-[#4abfc4] text-white shadow-md shadow-[#5acad0]/20 whitespace-nowrap flex-1 sm:flex-none"
        >
          {t('kaydetVeTamamla') || "Kaydet ve Tamamla"}
        </Button>

      </div>
      
    </DialogContent>
  )}
</Dialog>

<Dialog open={!!aiOzetGoster} onOpenChange={(isOpen) => { 
  if (!isOpen) {
    setAiOzetGoster(null);
    setAnaSayfaCevrilmisOzet(""); // 🌟 تصفير الترجمة عند النقر خارج النافذة
  } 
}}>
  {aiOzetGoster && (
    <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] p-0 overflow-hidden border-border shadow-2xl bg-card">
      
      <div className="bg-gradient-to-r from-amber-500 to-orange-400 p-8 text-white relative overflow-hidden flex items-center gap-5">
        <Sparkles size={120} className="absolute -right-8 -bottom-8 text-white opacity-20 rotate-12" />
        <div className="bg-white/20 p-4 rounded-3xl backdrop-blur-md shadow-inner relative z-10">
          <Sparkles size={32} className="text-white" />
        </div>
        <div className="relative z-10">
          <DialogTitle className="text-2xl font-black mb-1 drop-shadow-md text-white">
            {t('eskiTahlillerinOzetiBaslik') || "Eski Tahlillerin Özeti"}
          </DialogTitle>
          <p className="opacity-90 text-sm font-medium tracking-wide text-white">
            {(t('hastamizEtiketi') || "{{name}} Hastamız").replace("{{name}}", aiOzetGoster.hasta)}
          </p>
        </div>
      </div>
      
      <div className="p-8 bg-background">
        {aiOzetGoster.ai_ozet ? (
          <div className="bg-amber-50/50 border border-amber-200 rounded-3xl p-6 shadow-sm overflow-hidden flex flex-col">
            
            {/* 🌟 إضافة زر الترجمة بشكل أنيق أعلى النص */}
            <div className="flex justify-end mb-4">
              {!anaSayfaCevrilmisOzet && (
                <Button 
                  onClick={anaSayfaOzetiCevir}
                  disabled={anaSayfaCeviriliyor}
                  className="h-7 rounded-full bg-blue-600 text-white hover:bg-blue-700 text-[10px] font-bold px-3 flex items-center gap-1 shadow-md transition-all"
                >
                  <Languages size={12} />
                  {anaSayfaCeviriliyor ? (t('cevriliyor') || 'Çevriliyor...') : (t('tibbiCeviri') || 'Tıbbi Çeviri')}
                </Button>
              )}
            </div>

            <div className="max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              <p className="text-amber-900 font-medium leading-relaxed whitespace-pre-line text-sm">
                {/* 🌟 عرض المترجم إن وُجد، وإلا النص الأصلي */}
                {anaSayfaCevrilmisOzet ? anaSayfaCevrilmisOzet : aiOzetGoster.ai_ozet}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-muted border border-border rounded-3xl p-8 text-muted-foreground font-medium text-center flex flex-col items-center gap-3">
            <FileText size={40} className="opacity-40" />
            {t('hataTahlilNotuYok') || "Bu randevu için tahlil veya şikayet notu bulunmuyor."}
          </div>
        )}
        
        <Button 
          onClick={() => {
            setAiOzetGoster(null);
            setAnaSayfaCevrilmisOzet(""); // 🌟 تصفير الترجمة عند الضغط على زر Kapat
          }} 
          className="w-full mt-6 rounded-2xl font-bold h-14 bg-background border-2 border-border text-foreground transition-all hover:bg-muted"
        >
          {t('kapat') || "Kapat"}
        </Button>
      </div>
    </DialogContent>
  )}
</Dialog>

    </div>
  );
}