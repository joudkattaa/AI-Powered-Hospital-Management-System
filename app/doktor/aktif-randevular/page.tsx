"use client";

import { jsPDF } from "jspdf";
import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  CalendarClock, Clock, User, Activity, 
  ChevronLeft, CheckCircle, Calendar,
  Stethoscope, ClipboardList, CheckCircle2,
  Sparkles, FileText, 
  CalendarDays,
  Languages
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useLanguage } from "@/context/LanguageContext";

export default function AktifRandevular() {
  const { t ,locale} = useLanguage();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [muayeneNotu, setMuayeneNotu] = useState("");
  const [aiOzetGoster, setAiOzetGoster] = useState<any>(null); 
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [cevrilmisNot, setCevrilmisNot] = useState("");
  const [ceviriYapiliyor, setCeviriYapiliyor] = useState(false);
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const activeDoctorName = user.name || "Uzman Doktor"; // اسم افتراضي احترافي بدل Anas
const [cevrilmisOzet, setCevrilmisOzet] = useState("");
const [ozetCeviriliyor, setOzetCeviriliyor] = useState(false);
const [profosyonelNot, setProfosyonelNot] = useState("");

const profesyonelNotOlustur = async (hamNot: string) => {
    try {
      const response = await fetch('/api/ai-rapor', { // تأكد من اسم مسار الـ API الصحيح لديك
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          notlar: hamNot, // لاحظ أنني غيرت المفتاح إلى "notlar" ليتطابق مع الـ API الذي أرسلته لي سابقاً
          dil: locale 
        }),
      });
      
      const data = await response.json();
      if (response.ok) {
        setProfosyonelNot(data.rapor); // تأكد من اسم المفتاح القادم من الـ API (كان data.rapor في كودك)
      } else {
        alert("Rapor oluşturulurken bir hata oluştu.");
      }
    } catch (error) {
      console.error(error);
    }
  };
const ozetiCevir = async () => {
  if (!aiOzetGoster?.ai_ozet) return;
  
  setOzetCeviriliyor(true);
  try {
    const response = await fetch('/api/ai-ceviri', { 
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        metin: aiOzetGoster.ai_ozet,
        dil: locale // نأخذ لغة الطبيب من الـ useLanguage
      }), 
    });
    
    const data = await response.json();

    if (response.ok) {
      setCevrilmisOzet(data.ceviri); 
    } else {
      alert(data.error || t('hataCeviriSirasinda') || "Çeviri sırasında bir hata oluştu.");
    }
    
  } catch (error) {
    console.error("Sunucu Hatası:", error);
    alert(t('hataSunucuBaglanti') || "Sunucuya bağlanılamadı.");
  } finally {
    setOzetCeviriliyor(false);
  }
};
const aiIleCevir = async () => {
  if (!selectedAppointment?.notes) return;
  
  setCeviriYapiliyor(true);
  try {
    const response = await fetch('/api/ai-ceviri', { 
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // 🌟 التعديل هنا: قمنا بإضافة 'dil: locale' لنرسل لغة الواجهة الحالية للـ API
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

const aiIleRaporOlustur = async () => {
  if (!muayeneNotu) return;
  
  setYukleniyor(true); 
  try {
    const response = await fetch('/api/ai-rapor', { 
      method: 'POST',
      body: JSON.stringify({ notlar: muayeneNotu }),
    });
    const data = await response.json();
    setMuayeneNotu(data.rapor); 
  } catch (error) {
    console.error("AI Hatası:", error);
  } finally {
    setYukleniyor(false);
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

  // --- Şablon Çıktı Tasarımı ---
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
  doc.text("AKILLI HASTANE YONETIM SISTEMI | HIZLI RAPOR", 20, 35);

  // Kart Randevu Bilgileri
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
  // Muayene Sonuç Detayları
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

  // Alt Kurumsal İmza Bloğu
  const footerY = 260;
  doc.setDrawColor(200, 200, 200);
  doc.line(145, footerY + 2, 185, footerY + 2);
  doc.setFont("helvetica", "bold");
  
  // ملاحظة: تأكد أن متغير activeDoctorName معرف في المكون لديك، وإلا يمكنك تغييره إلى randevu.doktor
  doc.text(`Dr. ${cleanText(activeDoctorName)}`, 150, footerY + 8);
  
  doc.setFont("times", "italic");
  doc.text("Elektronik Imza", 153, footerY + 13);
  doc.setFont("courier", "normal");
  doc.setFontSize(6);
  doc.text(`AUTH-ID: ${Math.random().toString(36).substring(7).toUpperCase()}`, 155, footerY + 17);

  const rawPdfFilename = "Rapor";
  doc.save(`${rawPdfFilename}_${cleanText(randevu.hasta)}.pdf`);
};

const handleSave = async () => {
  if (!selectedAppointment) return;

  try {
    const response = await fetch('/api/randevu-guncelle', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        id: selectedAppointment.id,  
        not: muayeneNotu,            
        durum: 'Tamamlandı'          
      }),
    });

    if (response.ok) {
      setAppointments((prevAppointments) => 
        prevAppointments.filter((randevu) => randevu.id !== selectedAppointment.id)
      );
      
      setSelectedAppointment(null);
      setMuayeneNotu(""); 
      
      alert(t('muayeneKayitBasariliAlert') || "Muayene başarıyla kaydedildi! Hastaya bildirim gönderildi."); 
    } else {
      console.error("Veritabanına kaydedilirken bir hata oluştu.");
      alert(t('hataKayitBasarisiz') || "Kayıt başarısız oldu.");
    }
  } catch (error) {
    console.error("Sunucu bağlantı hatası:", error);
    alert(t('hataDurumGuncelleme') || "Bir hata oluştu.");
  }
};

useEffect(() => {
  const storedUser = localStorage.getItem("user");
  if (storedUser) {
    const user = JSON.parse(storedUser);

    const fetchRandevular = async () => {
      try {
        const res = await fetch(`/api/doktor-randevu-listesi?doktor_id=${user.id}`, {
          cache: 'no-store'
        });
        if (res.ok) {
          const data = await res.json();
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

const getInitials = (name: string) => {
  if (!name) return "H";
  return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().substring(0, 2);
};

const aktifRandevular = appointments.filter((app: any) => {
  if (app.durum !== 'Bekliyor') return false;

  if (app.tarih) {
    const randevuTarihi = new Date(app.tarih);
    const bugun = new Date();
    
    const randevuGunu = new Date(randevuTarihi.getFullYear(), randevuTarihi.getMonth(), randevuTarihi.getDate());
    const bugunGunu = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate());

    if (randevuGunu >= bugunGunu) {
      if (randevuGunu.getTime() === bugunGunu.getTime() && app.saat) {
        const [randevuSaati, randevuDakikasi] = app.saat.split(':').map(Number);
        const suAnkiSaat = bugun.getHours();
        const suAnkiDakika = bugun.getMinutes();
        
        const gecenSure = (suAnkiSaat * 60 + suAnkiDakika) - (randevuSaati * 60 + randevuDakikasi);
        if (gecenSure > 60) return false; 
      }
      return true;
    }
  }
  return false;
});

// 🌟 1. الفرز الذكي الشامل: (التاريخ أولاً -> ثم العاجل -> ثم كبار السن -> ثم الوقت)
aktifRandevular.sort((a, b) => {
  // أ: ترتيب الأيام (موعد اليوم يظهر قبل موعد الغد)
  if (a.tarih !== b.tarih) {
    return new Date(a.tarih).getTime() - new Date(b.tarih).getTime();
  }
  
  // ب: إذا كان الموعدان في نفس اليوم، نطبق الفرز الذكي!
  const acilA = a.urgency === 'Yüksek' ? 1 : 0;
  const acilB = b.urgency === 'Yüksek' ? 1 : 0;
  if (acilA !== acilB) return acilB - acilA; // العاجل أولاً

  const yasA = a.yas >= 65 ? 1 : 0;
  const yasB = b.yas >= 65 ? 1 : 0;
  if (yasA !== yasB) return yasB - yasA; // كبار السن ثانياً

  // ج: الترتيب الطبيعي حسب الوقت
  return a.saat?.localeCompare(b.saat);
});

// 🌟 2. التجميع بعد الفرز: الآن المواعيد ستدخل المجموعات وهي مرتبة بشكل مثالي
const groupedAppointments = aktifRandevular.reduce((groups: any, app: any) => {
  const date = app.tarih;
  if (!groups[date]) {
    groups[date] = [];
  }
  groups[date].push(app);
  return groups;
}, {});

// 3. ترتيب التواريخ لاستخدامها في العرض
const sortedDates = Object.keys(groupedAppointments).sort();
const bugunFormatted = new Date().toLocaleDateString('en-CA');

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
      <CalendarClock className="text-[#5acad0]" size={36} /> {t('aktifRandevularBaslik') || "Aktif Randevular"}
    </h1>
    <p className="text-muted-foreground mt-2 font-medium">
      {t('aktifRandevularDetayAciklama') || "Bugün ve gelecekteki bekleyen hasta randevularınız."}
    </p>
  </div>
</div>
<Card className="rounded-[2.5rem] border-border shadow-lg overflow-hidden bg-card">
  <div className="p-4 md:p-8 bg-card min-h-[400px]">
    {isLoading ? (
        <div className="flex flex-col items-center justify-center h-full pt-20 text-muted-foreground">
           <Activity size={40} className="animate-pulse text-[#5acad0]/50 mb-4" />
           <p className="font-bold">{t('randevularYukleniyor') || "Randevular yükleniyor..."}</p>
        </div>
    ) : aktifRandevular.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full pt-20 text-center">
           <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
             <Calendar size={40} className="text-muted-foreground opacity-50" />
           </div>
           <h3 className="text-xl font-black text-foreground mb-2">{t('bosVakitBaslik') || "Harika! Boş vaktiniz var."}</h3>
           <p className="text-muted-foreground font-medium max-w-sm">
             {t('aktifRandevuYokAciklama') || "Şu an için bekleyen aktif bir randevunuz bulunmuyor."}
           </p>
        </div>
    ) : (
      <div className="w-full">
        {sortedDates.map((date) => (
          <div key={date} className="space-y-4 mb-12">
            
            {/* Tarih Şeridi */}
            <div className="flex items-center gap-4 mb-6">
              <div className="h-px flex-1 bg-border"></div>
              <h2 className="text-sm font-black text-muted-foreground uppercase tracking-widest bg-muted px-6 py-2.5 rounded-full shadow-sm flex items-center gap-2 border border-border/50">
                <CalendarDays size={18} className="text-[#5acad0]" />
                {date === bugunFormatted ? (t('bugunEtiketi') || "BUGÜN (Bugünkü Randevular)") : date}
              </h2>
              <div className="h-px flex-1 bg-border"></div>
            </div>

            <div className="flex flex-col gap-4">
              {groupedAppointments[date]
                // 🌟 1. إضافة الترتيب الذكي داخل كل يوم
                .sort((a: any, b: any) => {
                  const acilA = a.urgency === 'Yüksek' ? 1 : 0;
                  const acilB = b.urgency === 'Yüksek' ? 1 : 0;
                  if (acilA !== acilB) return acilB - acilA;

                  const yasA = a.yas >= 65 ? 1 : 0;
                  const yasB = b.yas >= 65 ? 1 : 0;
                  if (yasA !== yasB) return yasB - yasA;

                  return a.saat?.localeCompare(b.saat);
                })
                .map((app: any) => (
                <Card key={app.id} className="p-4 md:p-6 rounded-3xl border border-border shadow-sm hover:shadow-md transition-all group bg-gradient-to-r from-card to-muted/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  
                  {/* 1. Hasta Bilgileri */}
                  <div className="flex items-center gap-4 md:w-[30%]">
                    <div className="w-14 h-14 rounded-2xl bg-[#5acad0]/10 text-[#5acad0] flex items-center justify-center font-black text-xl shrink-0">
                      {getInitials(app.hasta)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-lg line-clamp-1">{app.hasta}</p>
                        
                        {/* شارة الطوارئ */}
                        {app.urgency === 'Yüksek' && (
                          <span className="bg-red-500/10 text-red-600 text-[10px] px-2 py-0.5 rounded-full font-black animate-bounce shrink-0">
                            {t('acilEtiketi') || "ACİL"}
                          </span>
                        )}

                        {/* 🌟 2. إضافة شارة كبار السن */}
                        {app.yas >= 65 && (
                          <span className="bg-purple-500/10 text-purple-600 border border-purple-200 dark:border-purple-800/30 text-[10px] px-2 py-0.5 rounded-full font-black shrink-0">
                            65+ {t('oncelikli') || "ÖNCELİKLİ"}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">
                        {t('poliklinikKisa') || 'Pol'}: {t(app.poliklinik) || app.poliklinik || t('varsayilanPoliklinik') || 'Poliklinik'}
                      </p>
                    </div>
                  </div>

                  {/* ... (باقي الكود الخاص بالزمن والأزرار يبقى كما هو تماماً) ... */}
                  <div className="flex flex-row md:flex-col gap-4 md:gap-1 bg-muted/50 md:bg-transparent p-3 md:p-0 rounded-xl md:rounded-none flex-1 items-center md:items-start justify-center md:border-l md:border-border md:pl-6">
                    <div className="flex items-center text-sm font-bold text-foreground">
                      <Clock className="mr-2 text-[#5acad0]" size={18} />
                      {t('saatEtiketi') || "Saat:"} {app.saat}
                    </div>
                    <div className="flex items-center text-xs font-medium text-muted-foreground">
                      <Calendar className="mr-2 opacity-70" size={14} />
                      {app.tarih}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-3 md:w-[45%] justify-end shrink-0 w-full">
                    <span className="bg-amber-100 text-amber-700 text-xs font-bold px-4 py-2 rounded-xl animate-pulse hidden xl:block text-center mr-2">
                      {t('Bekliyor') || "Bekliyor"}
                    </span> 
                    <Button 
                      variant="outline"
                      className="w-full sm:w-auto rounded-xl border-dashed border-amber-500/50 text-amber-600 hover:bg-amber-50 h-12 px-5 transition-all"
                      onClick={() => setAiOzetGoster(app)}
                    >
                      <Sparkles size={18} className="mr-2" /> {t('aiOzetButon') || "AI Özet"}
                    </Button>

                    <Button 
                      onClick={() => {
                        setSelectedAppointment(app);
                        setMuayeneNotu(app.doktor_notu || "");
                      }}
                      className="w-full sm:w-auto rounded-xl bg-[#5acad0] hover:bg-[#48b0b6] text-white font-bold h-12 px-6 shadow-md shadow-[#5acad0]/20"
                    >
                      <CheckCircle size={18} className="mr-2" /> {t('muayeneEtButon') || "Muayene Et"}
                    </Button>
                  </div>

                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
</Card>

{/* 1. Muayene Paneli Modalı */}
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
      <div className="p-8 space-y-6 bg-background overflow-y-auto custom-scrollbar">
        
        {/* Hasta Şikayeti ve Çeviri Alanı */}
        {selectedAppointment.notes ? (
          <div className="bg-blue-50/50 border border-blue-200 rounded-3xl p-5 shadow-sm">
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
          <div className="bg-muted border border-border rounded-3xl p-4 text-muted-foreground font-medium text-center text-xs">
            {t('hataSikayetNotuYok') || "Hasta muayene öncesi herhangi bir şikayet notu eklemedi."}
          </div>
        )}

        {/* Doktor Notları Alanı */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-[11px] font-black uppercase text-muted-foreground tracking-widest flex items-center gap-2">
               <ClipboardList size={16} className="text-[#5acad0]"/> {t('doktorNotlari') || "Doktor Notları"}
            </label>
            
            {/* ✨ AI ile Profesyonelleştir Butonu ✨ */}
            <Button 
              onClick={aiIleRaporOlustur}
              disabled={!muayeneNotu || yukleniyor}
              className="h-8 rounded-full bg-amber-50 text-amber-600 border border-amber-200 hover:bg-amber-100 text-[10px] font-bold px-3 flex items-center gap-1 shadow-sm transition-all"
            >
              <Sparkles size={12} /> {yukleniyor ? (t('duzenleniyor') || 'Düzenleniyor...') : (t('aiIleProfesyonellestir') || 'AI ile Profesyonelleştir')}
            </Button>
          </div>

          <textarea 
            className="w-full h-40 bg-muted border-2 border-border rounded-3xl p-5 text-sm focus:border-[#5acad0] focus:ring-4 ring-[#5acad0]/10 outline-none transition-all resize-none text-foreground leading-relaxed placeholder:text-muted-foreground font-medium overflow-y-auto custom-scrollbar"
            placeholder={t('placeholderMuayeneNotuVaryasyon') || "Örn: Ateş 39, boğaz ağrısı, Parol yazıldı..."}
            value={muayeneNotu}
            onChange={(e) => setMuayeneNotu(e.target.value)}
          ></textarea>
        </div>

        {/* Alt Aksiyon Alanı */}
        <div className="p-4 bg-background border-t border-border/50 flex flex-wrap-reverse sm:flex-nowrap justify-end gap-3 shrink-0 relative z-10">
          <Button 
            variant="outline"
            onClick={() => setSelectedAppointment(null)} 
            className="h-11 px-5 rounded-xl font-bold text-muted-foreground border-border whitespace-nowrap flex-1 sm:flex-none"
          >
            {t('kapat') || "Kapat"}
          </Button>

          <Button 
            onClick={() => pdfIndir({ ...selectedAppointment, muayeneNotu: muayeneNotu })}
            disabled={!muayeneNotu}
            className="h-11 px-5 rounded-xl font-bold bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center gap-2 transition-all whitespace-nowrap shadow-sm flex-1 sm:flex-none"
          >
            <FileText size={18} /> {t('raporPdfButon') || "Rapor PDF"}
          </Button>

          <Button 
            onClick={handleSave} 
            className="h-11 px-6 rounded-xl font-bold bg-[#5acad0] hover:bg-[#4abfc4] text-white shadow-md shadow-[#5acad0]/20 whitespace-nowrap flex-1 sm:flex-none"
          >
            {t('kaydetVeTamamla') || "Kaydet ve Tamamla"}
          </Button>
        </div>

      </div>
    </DialogContent>
  )}
</Dialog>
      {/* 2. Yapay Zeka Klinik Özet Modalı */}
<Dialog open={!!aiOzetGoster} onOpenChange={(isOpen) => { 
  if (!isOpen) { 
    setAiOzetGoster(null); 
    setCevrilmisOzet(""); // 🌟 تصفير الترجمة عند إغلاق النافذة 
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
            {t('aiKlinikOzetiBaslik') || "AI Klinik Özeti"}
          </DialogTitle>
          <p className="opacity-90 text-sm font-medium tracking-wide text-white">
            {(t('aiAnalizEtiketi') || "{{name}} için yapay zeka analizi").replace("{{name}}", aiOzetGoster.hasta)}
          </p>
        </div>
      </div>
      
      <div className="p-8 bg-background">
        {aiOzetGoster.ai_ozet ? (
          <div className="bg-amber-50/50 border border-amber-200 rounded-3xl p-6 shadow-sm overflow-hidden flex flex-col">
            
            {/* 🌟 إضافة زر الترجمة هنا بشكل أنيق */}
            <div className="flex justify-end mb-4">
              {!cevrilmisOzet && (
                <Button 
                  onClick={ozetiCevir}
                  disabled={ozetCeviriliyor}
                  className="h-7 rounded-full bg-blue-600 text-white hover:bg-blue-700 text-[10px] font-bold px-3 flex items-center gap-1 shadow-md transition-all"
                >
                  <Languages size={12} />
                  {ozetCeviriliyor ? (t('cevriliyor') || 'Çevriliyor...') : (t('tibbiCeviri') || 'Tıbbi Çeviri')}
                </Button>
              )}
            </div>

            <div className="max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              <p className="text-amber-900 font-medium leading-relaxed whitespace-pre-line text-sm">
                {/* 🌟 عرض المترجم إن وُجد، وإلا التركي الأساسي */}
                {cevrilmisOzet ? cevrilmisOzet : aiOzetGoster.ai_ozet}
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
            setCevrilmisOzet(""); // 🌟 تصفير الترجمة عند إغلاق النافذة من الزر
          }} 
          className="w-full mt-6 rounded-2xl font-bold h-14 bg-background border-2 border-border text-foreground hover:bg-muted transition-all"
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