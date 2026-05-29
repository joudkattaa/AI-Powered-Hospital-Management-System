"use client";

import { jsPDF } from "jspdf";
import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Search, Archive, CalendarDays, Activity, 
  ChevronLeft, FileText, UserCircle, History,
  Sparkles,
  Download,
  AlertCircle,
  Calendar,
  Clock,
  Languages,
  ClipboardList
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useLanguage } from "@/context/LanguageContext";

export default function RandevuArsivi() {
  const { t ,locale} = useLanguage();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [muayeneNotu, setMuayeneNotu] = useState("");
  const [cevrilmisNot, setCevrilmisNot] = useState("");
  const [ceviriYapiliyor, setCeviriYapiliyor] = useState(false);
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const activeDoctorName = user.name || "Uzman Doktor"; // اسم افتراضي احترافي بدل Anas
  const [cevrilmisOzet, setCevrilmisOzet] = useState("");
  const [arsivCevrilmisOzet, setArsivCevrilmisOzet] = useState("");
const [arsivCeviriliyor, setArsivCeviriliyor] = useState(false);

const arsivOzetiCevir = async () => {
  if (!selectedAppointment?.ai_ozet) return;
  
  setArsivCeviriliyor(true);
  try {
    const response = await fetch('/api/ai-ceviri', { 
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        metin: selectedAppointment.ai_ozet,
        dil: locale // نأخذ لغة البرنامج الحالية
      }), 
    });
    
    const data = await response.json();

    if (response.ok) {
      setArsivCevrilmisOzet(data.ceviri); 
    } else {
      alert(data.error || t('hataCeviriSirasinda') || "Çeviri sırasında bir hata oluştu.");
    }
    
  } catch (error) {
    console.error("Sunucu Hatası:", error);
    alert(t('hataSunucuBaglanti') || "Sunucuya bağlanılamadı.");
  } finally {
    setArsivCeviriliyor(false);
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

const aiIleCevir = async () => {
  if (!selectedAppointment?.notes) return;
  
  setCeviriYapiliyor(true);
  try {
    const response = await fetch('/api/ai-ceviri', { 
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // أضفنا dil: locale هنا ليقوم بإرسال لغة البرنامج الحالية للـ API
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
  doc.text(`Dr. ${cleanText(activeDoctorName)}`, 150, footerY + 8);
  doc.setFont("times", "italic");
  doc.text("Elektronik Imza", 153, footerY + 13);
  doc.setFont("courier", "normal");
  doc.setFontSize(6);
  doc.text(`AUTH-ID: ${Math.random().toString(36).substring(7).toUpperCase()}`, 155, footerY + 17);

  const rawPdfFilename = "Rapor";
  // تم تطبيق cleanText هنا أيضاً لضمان عدم وجود أحرف غير مقبولة في اسم الملف
  doc.save(`${rawPdfFilename}_${cleanText(randevu.hasta || 'Hasta')}.pdf`);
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

const getInitials = (name: string) => {
  if (!name) return "H";
  return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().substring(0, 2);
};

const filteredAndArchivedAppointments = appointments.filter((app: any) => {
  if (searchTerm && !app.hasta.toLowerCase().includes(searchTerm.toLowerCase())) return false;

  const currentStatus = (app.status || app.durum || "").toString().toLowerCase();

  if (currentStatus.includes('tamamland') || currentStatus.includes('iptal')) return true;

  if (app.tarih) {
    const randevuTarihi = new Date(app.tarih);
    const bugun = new Date();
    
    const randevuGunu = new Date(randevuTarihi.getFullYear(), randevuTarihi.getMonth(), randevuTarihi.getDate());
    const bugunGunu = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate());

    if (randevuGunu < bugunGunu && currentStatus.includes('bekliyor')) return true;

    if (randevuGunu.getTime() === bugunGunu.getTime() && app.saat) {
      const [randevuSaati, randevuDakikasi] = app.saat.split(':').map(Number);
      const suAnkiSaat = bugun.getHours();
      const suAnkiDakika = bugun.getMinutes();
      
      const gecenSure = (suAnkiSaat * 60 + suAnkiDakika) - (randevuSaati * 60 + randevuDakikasi);
      if (currentStatus.includes('bekliyor') && gecenSure > 60) return true;
    }
  }
  
  return false; 
});

// Sıralama ayarı
filteredAndArchivedAppointments.sort((a, b) => {
  const dateA = new Date(`${a.tarih}T${a.saat || '00:00'}`);
  const dateB = new Date(`${b.tarih}T${b.saat || '00:00'}`);
  return dateB.getTime() - dateA.getTime();
});

// Arşivi günlere göre gruplama
const groupedArchive = filteredAndArchivedAppointments.reduce((groups: any, app: any) => {
  const date = app.tarih;
  if (!groups[date]) {
    groups[date] = [];
  }
  groups[date].push(app);
  return groups;
}, {});

// Tarih sıralaması (Yeniden eskiye)
const sortedArchiveDates = Object.keys(groupedArchive).sort((a, b) => {
  return new Date(b).getTime() - new Date(a).getTime();
});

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
      <Archive className="text-[#5acad0]" size={36} /> {t('randevuArsiviBaslik') || "Randevu Arşivi"}
    </h1>
    <p className="text-muted-foreground mt-2 font-medium">
      {t('randevuArsiviAciklama') || "Geçmiş, tamamlanan veya kaçırılan tüm randevu kayıtlarınız."}
    </p>
  </div>
  <div className="relative w-full md:w-80">
    <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
    <input 
      type="text" 
      placeholder={t('placeholderHastaAdiIleAra') || "Hasta adı ile ara..."} 
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
      className="w-full h-14 pl-12 pr-4 bg-card border-2 border-border text-foreground rounded-2xl text-sm focus:border-[#5acad0] focus:ring-4 ring-[#5acad0]/10 outline-none transition-all font-medium shadow-sm"
    />
  </div>
</div>

<Card className="rounded-[2.5rem] border-border shadow-lg overflow-hidden bg-card">
  <div className="overflow-x-auto p-4 md:p-8 bg-card min-h-[400px]">
    {isLoading ? (
        <div className="flex flex-col items-center justify-center h-full pt-20 text-muted-foreground">
           <Activity size={40} className="animate-pulse text-[#5acad0]/50 mb-4" />
           <p className="font-bold">{t('arsivYukleniyor') || "Arşiv yükleniyor..."}</p>
        </div>
    ) : filteredAndArchivedAppointments.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full pt-20 text-center">
           <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
             <Archive size={40} className="text-muted-foreground opacity-50" />
           </div>
           <h3 className="text-xl font-black text-foreground mb-2">{t('arsivBosBaslik') || "Arşiv Boş"}</h3>
           <p className="text-muted-foreground font-medium max-w-sm">
             {t('arsivBosAciklama') || "Arşivinizde henüz tamamlanmış veya kaçırılmış bir randevu bulunmuyor."}
           </p>
        </div>
    ) : (
      <div className="space-y-10">
        {sortedArchiveDates.map((date) => (
          <div key={date} className="space-y-4">
            
            <div className="flex items-center gap-4 mb-4">
              <div className="h-px flex-1 bg-border"></div>
              <h2 className="text-sm font-black text-muted-foreground uppercase tracking-widest bg-muted px-5 py-2 rounded-full shadow-sm flex items-center gap-2 border border-border/50">
                <CalendarDays size={16} className="text-[#5acad0]" />
                {t('arsivTarihEtiketi') || "ARŞİV"}: {date}
              </h2>
              <div className="h-px flex-1 bg-border"></div>
            </div>

            <table className="w-full border-separate border-spacing-y-3">
              <thead>
                <tr className="text-muted-foreground text-[10px] font-black uppercase tracking-[3px] text-left">
                  <th className="px-6 pb-2 w-[20%]">{t('tabloSaat') || "Saat"}</th>
                  <th className="px-6 pb-2 w-[40%]">{t('tabloHasta') || "Hasta"}</th>
                  <th className="px-6 pb-2 w-[25%]">{t('tabloDurum') || "Durum"}</th>
                  <th className="px-6 pb-2 w-[15%] text-right">{t('tabloDetaylar') || "Detaylar"}</th>
                </tr>
              </thead>
              <tbody>
                {groupedArchive[date].map((app: any) => {
                  const currentStatus = (app.status || app.durum || "").toString().toLowerCase();
                  const isMissed = currentStatus.includes('bekliyor');
                  const displayStatus = app.durum || app.status || "Tamamlandı";

                  return (
                    <tr key={app.id} className="rounded-3xl border border-border shadow-md hover:shadow-md transition-all group bg-gradient-to-r from-card to-muted/10">
                      <td className="px-6 py-5 font-black text-foreground tabular-nums rounded-l-3xl">
                        <div className="flex items-center gap-3">
                          <Activity size={18} className="text-muted-foreground/50" />
                          <span className="text-sm font-bold">{app.saat}</span>
                        </div>
                      </td>
                      
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-[#5acad0]/10 text-[#5acad0] flex items-center justify-center font-black">
                            {getInitials(app.hasta)}
                          </div>
                          <div>
                            <p className="font-bold text-sm">{app.hasta}</p>
                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                              {t(app.poliklinik) || app.poliklinik || t('varsayilanPoliklinik') || 'Poliklinik'}
                            </p>
                          </div>
                        </div>
                      </td>
                      
                      <td className="px-6 py-5">
                        {isMissed ? (
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-red-500"></span>
                            <span className="text-xs font-bold text-red-600 uppercase tracking-wider bg-red-500/10 px-3 py-1 rounded-full">
                              {t('kacirildiEtiketi') || "Kaçırıldı (Gelmedi)"}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider bg-emerald-500/10 px-3 py-1 rounded-full">
                              {t(displayStatus) || displayStatus}
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="px-6 py-5 text-right rounded-r-3xl">
                        <Button 
                          variant="ghost"
                          onClick={() => setSelectedAppointment(app)}
                          className="rounded-xl font-bold hover:bg-[#5acad0]/10 hover:text-[#5acad0] transition-all text-muted-foreground"
                        >
                          <FileText size={18} className="mr-2" /> {t('raporGosterButon') || "Rapor"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    )}
  </div>
</Card>
{/* Arşiv Detayları Görüntüleme Modalı */}
<Dialog open={!!selectedAppointment} onOpenChange={(isOpen) => { if (!isOpen) setSelectedAppointment(null); }}>
  {selectedAppointment && (
    <DialogContent className="sm:max-w-[550px] rounded-[2rem] p-0 overflow-hidden border-border shadow-2xl bg-card max-h-[90vh] flex flex-col">
      
      {/* 1. HEADER (Üst Kısım - Sabit) */}
      <div className="p-6 bg-slate-50/80 border-b border-border/50 shrink-0 flex items-center justify-between backdrop-blur-sm relative z-10">
        <DialogTitle className="text-xl font-black flex items-center gap-3 m-0 text-slate-800">
          <History className="text-[#5acad0]" size={24} /> 
          <span>{t('randevuGecmisiDetayBaslik') || "Randevu Geçmişi"}</span>
        </DialogTitle>
        {/* Durum Rozeti */}
        <span className="text-[10px] bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-full uppercase font-black tracking-widest shadow-sm">
          {t('Tamamlandı') || "Tamamlandı"}
        </span>
      </div>
      
      {/* 2. BODY (İçerik Alanı - Kaydırılabilir) */}
      <div className="p-6 space-y-6 flex-1 overflow-y-auto custom-scrollbar bg-background">  
        {/* Hasta Bilgi Kartı */}
        <div className="flex items-center gap-4 bg-muted/30 p-5 rounded-[2rem] border border-border/50 transition-all hover:bg-muted/50">
          <div className="bg-[#5acad0]/10 p-3 rounded-2xl">
            <UserCircle size={32} className="text-[#5acad0]" />
          </div>
          <div>
            <p className="font-black text-lg text-muted-foreground">{selectedAppointment.hasta}</p>
            <p className="text-xs font-bold text-muted-foreground flex items-center gap-2 mt-1">
              <Calendar size={13} /> {selectedAppointment.tarih} 
              <span className="opacity-50">|</span>
              <Clock size={13} /> {selectedAppointment.saat}
            </p>
          </div>
        </div>

        {/* Hasta Şikayeti Bölümü */}
        {selectedAppointment.notes ? (
          <div className="bg-blue-50/50 border border-blue-200 rounded-3xl p-5 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <label className="text-[11px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2">
                <FileText size={16} /> {t('hastaninSikayeti') || "Hastanın Şikayeti"}
              </label>
              
              <Button 
                onClick={aiIleCevir}
                disabled={ceviriYapiliyor}
                className="h-8 rounded-full bg-blue-600 text-white hover:bg-blue-700 text-[10px] font-bold px-4 flex items-center gap-1.5 shadow-md transition-all"
              >
                <Languages size={14} /> 
                {ceviriYapiliyor ? (t('cevriliyor') || 'Çevriliyor...') : (t('aiTibbiCeviriButon') || 'AI Tıbbi Çeviri')}
              </Button>
            </div>

            <div className="space-y-3">
              {cevrilmisNot && (
                 <div className="bg-emerald-50 border-l-4 border-emerald-500 p-3.5 rounded-r-xl text-emerald-900 text-sm font-semibold">
                    <span className="block text-[10px] uppercase text-emerald-600 mb-1.5 font-black">{t('turkceCeviriEtiketi') || "Türkçe Çeviri:"}</span>
                    {cevrilmisNot}
                 </div>
              )}
              <div className="bg-white/60 p-3.5 rounded-xl border border-blue-100">
                <span className="block text-[10px] uppercase text-blue-500 mb-1.5 font-black">{t('orijinalMetinEtiketi') || "Orijinal Metin:"}</span>
                <p className="text-blue-900 font-medium text-sm leading-relaxed whitespace-pre-wrap opacity-90">
                  {selectedAppointment.notes}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-muted border border-border rounded-3xl p-5 text-muted-foreground font-medium text-center text-xs">
            {t('hataSikayetNotuYok') || "Hasta muayene öncesi herhangi bir şikayet notu eklemedi."}
          </div>
        )}

        {/* Yapay Zeka Tahlil Özeti */}
{selectedAppointment.ai_ozet && !selectedAppointment.ai_ozet.includes("olmadığı için") && (
  <div className="space-y-2">
    <div className="flex justify-between items-center ml-2">
      <label className="text-[11px] font-black uppercase text-amber-600 tracking-widest flex items-center gap-2">
        <Sparkles size={14} /> {t('aiTahlilAnaliziEtiketi') || "AI Tahlil Analizi"}
      </label>

      {/* 🌟 زر الترجمة يظهر فقط إذا لم يتم ترجمة النص بعد */}
      {!arsivCevrilmisOzet && (
        <Button 
          onClick={arsivOzetiCevir}
          disabled={arsivCeviriliyor}
          className="h-7 rounded-full bg-blue-600 text-white hover:bg-blue-700 text-[10px] font-bold px-3 flex items-center gap-1 shadow-md transition-all"
        >
          <Languages size={12} />
          {arsivCeviriliyor ? (t('cevriliyor') || 'Çevriliyor...') : (t('tibbiCeviri') || 'Tıbbi Çeviri')}
        </Button>
      )}
    </div>
    
    <div className="bg-amber-50/50 border border-amber-200/60 p-5 rounded-[1.5rem] text-sm font-semibold leading-relaxed text-amber-900/80 whitespace-pre-wrap italic shadow-inner">
      {/* 🌟 عرض النص المترجم إذا وجد، وإلا التركي الأصلي */}
      {arsivCevrilmisOzet ? arsivCevrilmisOzet : selectedAppointment.ai_ozet}
    </div>
  </div>
)}

        {/* Klinik Değerlendirme ve Doktor Notları */}
        <div className="space-y-2">
          <label className="text-[11px] font-black uppercase text-slate-500 tracking-widest ml-2 flex items-center gap-2">
             <ClipboardList size={14} className="text-slate-400" /> {t('klinikDegerlendirmeVeSonuc') || "Klinik Değerlendirme ve Sonuç"}
          </label>
          <div className="bg-slate-50 p-6 rounded-[2rem] min-h-[120px] text-sm font-bold leading-relaxed border border-slate-200 text-slate-700 shadow-inner">
            {((selectedAppointment.status || selectedAppointment.durum || "").toLowerCase().includes('bekliyor')) ? (
              <div className="flex flex-col items-center justify-center py-6 text-red-400">
                <AlertCircle size={28} className="mb-3 opacity-80" />
                <span className="italic font-medium">{t('hastaRandevuyaKatilmadi') || "Hasta randevuya katılmadı."}</span>
              </div>
            ) : (
              selectedAppointment.doktor_notu || selectedAppointment.muayeneNotu || <span className="text-muted-foreground italic font-medium">{t('notBulunamadi') || "Not bulunmadı."}</span>
            )}
          </div>
        </div>

      </div>

      {/* 3. FOOTER (Aksiyon Butonları - Sabit) */}
      <div className="p-4 bg-background border-t border-border/50 flex gap-3 shrink-0 relative z-10">
        <Button 
          onClick={() => pdfIndir(selectedAppointment)}
          disabled={!(selectedAppointment?.doktor_notu || selectedAppointment?.muayeneNotu)}
          className="flex-1 h-12 rounded-2xl font-bold bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-500/20"
        >
          <Download size={18} /> {t('raporuIndirButon') || "Raporu İndir"}
        </Button>

        <Button 
          variant="outline"
          onClick={() => setSelectedAppointment(null)} 
          className="px-8 h-12 rounded-2xl font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 border-transparent transition-all"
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