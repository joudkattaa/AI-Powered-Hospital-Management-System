"use client";
import type { PatientAppointment } from '@/lib/client-types';
import { todayInIstanbul } from '@/lib/appointments/time';
import { jsPDF } from "jspdf";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { History, CalendarX, FileText, ChevronRight, ArrowLeft, Building2, CalendarDays, Clock, Stethoscope, Languages } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useLanguage } from "@/context/LanguageContext";


export default function GecmisRandevular() {
  const [gecmisRandevular, setGecmisRandevular] = useState<PatientAppointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { t, locale } = useLanguage();
  const [seciliRandevu, setSeciliRandevu] = useState<PatientAppointment | null>(null);
  const [gosterilenNot, setGosterilenNot] = useState("");
  const [ceviriYukleniyor, setCeviriYukleniyor] = useState(false);

useEffect(() => {
  if (seciliRandevu) {
    setGosterilenNot(seciliRandevu.doktor_notu || "");
  }
}, [seciliRandevu]);

const handleTranslate = async () => {
  if (!seciliRandevu?.doktor_notu) return;
  
  setCeviriYukleniyor(true);
  try {
    const res = await fetch('/api/ai-ceviri', { 
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        metin: seciliRandevu.doktor_notu, 
        dil: locale // 🌟 التعديل السحري هنا: أخذنا لغة المريض الحالية بدل تثبيتها على العربي
      })
    });
    
    const data = await res.json();
    if (data.ceviri) {
      setGosterilenNot(data.ceviri); 
    }
  } catch (error) {
    console.error("Çeviri hatası:", error);
  } finally {
    setCeviriYukleniyor(false);
  }
};

  useEffect(() => {
    const fetchRandevular = async () => {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        const patientId = JSON.parse(storedUser).id;
        try {
          const res = await fetch(`/api/hasta-randevulari?patient_id=${patientId}`);
          if (res.ok) {
            const data = await res.json();
            const bugun = todayInIstanbul();
            const gecmis = data.filter((randevu: PatientAppointment) => 
              randevu.durum === 'İptal Edildi' || randevu.durum === 'Tamamlandı' || 
              randevu.durum === 'Kaçırıldı' || 
              randevu.tarih < bugun
            );
            gecmis.sort((a: PatientAppointment, b: PatientAppointment) => {
              if (b.tarih !== a.tarih) {
                return b.tarih.localeCompare(a.tarih);
              }
              return b.saat.localeCompare(a.saat);
            });
            
            setGecmisRandevular(gecmis);
          }
        } catch (error) {
          console.error("Randevular çekilemedi:", error);
        } finally {
          setIsLoading(false);
        }
      }
    };
    fetchRandevular();
  }, []);

  // --- Müzakerelere göre temiz tutulan PDF İndirme Fonksiyonu ---
  const pdfIndir = () => {
    if (!seciliRandevu) return;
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

    // 1. Header (Üst Alan Arka Planı)
    doc.setFillColor(45, 55, 72); 
    doc.rect(0, 0, 210, 50, 'F'); 

    // Altın Şerit Çizgisi
    doc.setDrawColor(212, 175, 55); 
    doc.setLineWidth(1.5);
    doc.line(0, 50, 210, 50);

    // 2. Başlık ve Kurumsal Slogan
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.text("AI-HEALTH CONNECT", 20, 25);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("AKILLI HASTANE YONETIM SISTEMI | TIBBI RAPOR", 20, 35);

    // 3. Hasta Bilgileri Kart Tasarımı
    doc.setFillColor(245, 247, 250); 
    doc.roundedRect(15, 60, 180, 35, 3, 3, 'F');
    
    doc.setTextColor(45, 55, 72);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("HASTA VE RANDEVU BILGILERI", 20, 70);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Doktor: Dr. ${cleanText(seciliRandevu.doktor)}`, 25, 78);
    doc.text(`Poliklinik: ${cleanText(seciliRandevu.poliklinik)}`, 25, 85);
    doc.text(`Tarih: ${seciliRandevu.tarih} || Saat: ${seciliRandevu.saat}`, 120, 85);

    // 4. Muayene Sonuç Metni Alanı
    doc.setTextColor(26, 32, 44);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("MUAYENE SONUCU VE DEGERLENDIRME", 20, 110);
    
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(20, 113, 190, 113);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(50, 50, 50);

    const originalText = seciliRandevu.doktor_notu || "Rapor bulunmamaktadir.";
    const cleanedText = cleanText(originalText);
    const splitText = doc.splitTextToSize(cleanedText, 170);
    
    doc.text(splitText, 20, 125, { lineHeightFactor: 1.5 });

    // 5. Kurumsal Alt İmza Bloğu (Footer)
    const footerY = 260;
    doc.setDrawColor(226, 232, 240);
    doc.line(20, footerY - 5, 190, footerY - 5);

    doc.setTextColor(45, 55, 72);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(`Dr. ${cleanText(seciliRandevu.doktor)}`, 150, footerY + 8);

    doc.setFont("times", "italic"); 
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text("Elektronik Imza", 153, footerY + 13);

    doc.setFont("courier", "normal");
    doc.setFontSize(6);
    doc.text(`ID: ${Math.random().toString(36).substring(7).toUpperCase()}`, 155, footerY + 17);

    doc.setTextColor(160, 174, 192);
    doc.text(`Dokuman No: ${Math.floor(Math.random() * 1000000)}`, 90, 285);

    const rawPdfFilename = "Tibbi_Rapor";
    doc.save(`${cleanText(seciliRandevu.hasta || 'Hasta')}_${rawPdfFilename}.pdf`);
  };

  // --- Randevuları Tarihe Göre Gruplama İşlemi ---
  const groupedRandevular = gecmisRandevular.reduce((acc, randevu) => {
    const date = randevu.tarih;
    if (!acc[date]) acc[date] = [];
    acc[date].push(randevu);
    return acc;
  }, {} as Record<string, PatientAppointment[]>);

  const sortedDates = Object.keys(groupedRandevular).sort((a, b) => b.localeCompare(a));

  return (
    <div className="p-6 md:p-10 space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-32">
      <div className="relative flex flex-col items-center justify-center mb-10 mt-2">      
        <div className="absolute left-0 top-0 md:top-1/2 md:-translate-y-1/2 rtl:left-auto rtl:right-0">
          <Button 
              variant="ghost" 
              className="rounded-xl hover:bg-muted text-muted-foreground h-12 w-12 p-0"
              onClick={() => {
                router.push("/hasta/hasta-sayfasi");
              }}
            >
              <ArrowLeft size={24} className="rtl:rotate-180" />
            </Button>
        </div>
        <div className="flex flex-row items-center gap-2 text-center px-12 mt-8 md:mt-0">
          <div className="w-10 h-10 rounded-[1rem] bg-primary/10 text-primary flex items-center justify-center mb-1 shadow-sm">
            <History size={20} />
          </div>
          <h1 className="text-xl md:text-2xl font-black text-primary tracking-tight">
            {t('gecmisRandevularimBaslik') || "Geçmiş Randevularım"}
          </h1>
        </div>
        <p className="text-muted-foreground font-medium text-xs md:text-sm max-w-[250px] md:max-w-none text-center">
          {t('gecmisRandevularimAciklama') || "Daha önce tamamlanmış veya süresi geçmiş muayenelerinizin listesi."}
        </p>
      </div>

      <Card className="rounded-[2.5rem] border-border shadow-lg overflow-hidden bg-card">
        <div className="overflow-x-auto p-4 md:p-8 bg-card min-h-[400px]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full pt-20 text-muted-foreground">
              <Clock className="animate-spin text-primary/50 mb-4" size={40} />
              <p className="font-bold text-sm">
                {t('randevularYukleniyor') || "Geçmiş randevularınız yükleniyor..."}
              </p>
            </div>
          ) : gecmisRandevular.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full pt-20 text-center">
              <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <CalendarX size={40} className="text-muted-foreground opacity-50" />
              </div>
              <h3 className="text-xl font-black text-foreground mb-2">
                {t('gecmisRandevuBulunamadiBaslik') || "Geçmiş Randevu Bulunamadı"}
              </h3>
              <p className="text-muted-foreground font-medium text-sm max-w-sm">
                {t('gecmisRandevuBulunamadiAciklama') || "Sistemde kayıtlı daha önce gerçekleşmiş bir randevunuz bulunmuyor."}
              </p>
            </div>
          ) : (
            <div className="space-y-10">
              {sortedDates.map((date) => (
                <div key={date} className="space-y-4">
                  
                  {/* --- Tarih Ayracı (Doktor sayfasındaki gibi) --- */}
                  <div className="flex items-center gap-4 mb-4">
                    <div className="h-px flex-1 bg-border"></div>
                    <h2 className="text-sm font-black text-muted-foreground uppercase tracking-widest bg-muted px-5 py-2 rounded-full shadow-sm flex items-center gap-2 border border-border/50">
                      <CalendarDays size={16} className="text-primary" />
                      {t('arsivTarihEtiketi') || "ARŞİV"}: {date}
                    </h2>
                    <div className="h-px flex-1 bg-border"></div>
                  </div>

                  <table className="w-full border-separate border-spacing-y-3">
                    <thead>
                      <tr className="text-muted-foreground text-[10px] font-black uppercase tracking-[3px] text-left rtl:text-right">
                        <th className="px-6 pb-2 w-[15%]">{t('tabloSaat') || "Saat"}</th>
                        <th className="px-6 pb-2 w-[35%]">{t('doktorBilgisiEtiketi') || "Doktor Bilgisi"}</th>
                        <th className="px-6 pb-2 w-[25%]">{t('calistigiHastaneEtiketi') || "Hastane"}</th>
                        <th className="px-6 pb-2 w-[15%]">{t('tabloDurum') || "Durum"}</th>
                        <th className="px-6 pb-2 w-[10%] text-right rtl:text-left">{t('tabloDetay') || "Detay"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupedRandevular[date].map((randevu: PatientAppointment) => (
                        <tr key={randevu.id} className="rounded-3xl border border-border shadow-md hover:shadow-md transition-all group bg-gradient-to-r from-card to-muted/10">
                          <td className="px-6 py-5 font-black text-foreground tabular-nums rounded-l-3xl rtl:rounded-l-none rtl:rounded-r-3xl">
                            <div className="flex items-center gap-3">
                              <Clock size={18} className="text-muted-foreground/50" />
                              <span className="text-sm font-bold">{randevu.saat}</span>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-black">
                                <Stethoscope size={20} />
                              </div>
                              <div>
                                <p className="font-bold text-sm">Dr. {randevu.doktor}</p>
                                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">
                                  {t(randevu.poliklinik) || randevu.poliklinik}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-2">
                              <Building2 size={16} className="text-emerald-500" />
                              <span className="text-xs font-bold text-foreground/80">
                                {t(randevu.hastane) || randevu.hastane || t('varsayilanHastaneFallback') || "Devlet Hastanesi"}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            {randevu.durum === 'Kaçırıldı' ? (
                              <div className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-red-500"></span>
                                <span className="text-[10px] font-black uppercase tracking-wider text-red-600 bg-red-500/10 px-3 py-1 rounded-full">
                                  {t('kacirildiEtiketi') || "Kaçırıldı"}
                                </span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-500/10 px-3 py-1 rounded-full">
                                  {t('Tamamlandı') || "Tamamlandı"}
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-5 text-right rounded-r-3xl rtl:rounded-r-none rtl:rounded-l-3xl">
                            <Button 
                              variant="ghost"
                              size="sm"
                              onClick={() => setSeciliRandevu(randevu)}
                              className="rounded-xl font-bold text-primary hover:bg-primary/10 transition-all text-xs h-9"
                            >
                              {t('sonucuGorButon') || "Sonucu Gör"} <ChevronRight size={14} className="ml-1 rtl:mr-1 rtl:ml-0 rtl:rotate-180" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Doktor Notu / Muayene Sonucu Gösterme Modalı */}
      <Dialog open={!!seciliRandevu} onOpenChange={(isOpen) => { if (!isOpen) setSeciliRandevu(null); }}>
        {seciliRandevu && (
          <DialogContent className="sm:max-w-[450px] rounded-[2rem] border-border shadow-2xl bg-card p-6 md:p-8">
            <DialogTitle className="text-xl font-black mb-5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <FileText size={16} />
              </div> 
              {t('muayeneSonucuDetayBaslik') || "Muayene Sonucu"}
            </DialogTitle>
            
            <div className="space-y-4">
              <div className="bg-muted/50 border border-border p-4 rounded-2xl">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">
                  {t('tabloDoktor') || "Doktor"}
                </p>
                <p className="font-bold text-foreground text-sm">
                  Dr. {seciliRandevu.doktor} <span className="text-xs font-medium text-muted-foreground ml-1 rtl:mr-1 rtl:ml-0">({t(seciliRandevu.poliklinik) || seciliRandevu.poliklinik})</span>
                </p>
              </div>

              <div className="bg-primary/5 border border-primary/20 p-4 rounded-2xl mt-2">
                <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-2 flex items-center gap-1">
                  <FileText size={12} /> {t('doktorNotuReceteEtiketi') || "Doktor Notu / Reçete"}
                </p>
                <div className="max-h-[150px] overflow-y-auto pr-2 custom-scrollbar">
                  <p className="text-xs font-medium text-foreground/90 leading-relaxed whitespace-pre-wrap">
  {gosterilenNot || t('muayeneNotuGirmemişDetayFallback')}
</p>
                </div>
              </div>
            </div>
            
            <div className="mt-6 flex justify-end gap-3">
<Button 
  size="sm" 
  variant="outline" 
  onClick={handleTranslate} 
  disabled={ceviriYukleniyor || !seciliRandevu?.doktor_notu}
  className="rounded-xl font-bold px-4 h-9 text-xs border-primary text-primary hover:bg-primary/10 flex items-center gap-2"
>
  <Languages size={14} /> 
  {ceviriYukleniyor ? (t('cevriliyor') || "Çevriliyor...") : (t('tibbiCeviri') || "Tıbbi Çeviri")}
</Button>
              <Button 
                size="sm" 
                onClick={pdfIndir} 
                disabled={!seciliRandevu.doktor_notu}
                className="rounded-xl font-bold px-5 h-9 text-xs bg-emerald-500 text-white hover:bg-emerald-600 shadow-md flex items-center gap-2"
              >
                <FileText size={14} /> {t('pdfIndirButon') || "PDF İndir"}
              </Button>
              
              <Button 
                size="sm" 
                onClick={() => setSeciliRandevu(null)} 
                className="rounded-xl font-bold px-6 h-9 text-xs bg-primary text-white hover:bg-primary/90"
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