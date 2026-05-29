"use client";

import { useState, useEffect } from "react";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext"; // Çeviri hook'unu ekledik

import { 
  CalendarClock, CalendarX, Home, Stethoscope, 
  MapPin, ChevronRight, FileText, Clock,
  ArrowLeft,
  Building2
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

export default function AktifRandevularim() {
const [aktifRandevular, setAktifRandevular] = useState<any[]>([]);
const [isLoading, setIsLoading] = useState(true);
const [seciliRandevu, setSeciliRandevu] = useState<any>(null);
const router = useRouter();
const { t } = useLanguage();

useEffect(() => {
  const fetchRandevular = async () => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const patientId = JSON.parse(storedUser).id;
      try {
        const res = await fetch(`/api/hasta-randevulari?patient_id=${patientId}`);
        if (res.ok) {
          const data = await res.json();
          
          const now = new Date();
          const today = new Date();
          today.setHours(0, 0, 0, 0); 
          const currentTotalMinutes = now.getHours() * 60 + now.getMinutes();

          const filteredGelecek = data.filter((randevu: any) => {
            const status = randevu.durum?.toLowerCase();
            if (status !== 'bekliyor') return false;

            const rDate = new Date(randevu.tarih);
            rDate.setHours(0, 0, 0, 0);
            if (rDate < today) return false;

            if (rDate.getTime() === today.getTime()) {
              const appointmentTimeParts = randevu.saat.split(':'); 
              const rTotalMinutes = parseInt(appointmentTimeParts[0]) * 60 + parseInt(appointmentTimeParts[1]);
              
              return rTotalMinutes >= (currentTotalMinutes - 15);
            }

            return true;
          });
          filteredGelecek.sort((a: any, b: any) => {
            if (a.tarih !== b.tarih) {
              return a.tarih.localeCompare(b.tarih);
            }
            return a.saat.localeCompare(b.saat);
          });
          
          setAktifRandevular(filteredGelecek);
        }
      } catch (error) {
        console.error("Hata:", error);
      } finally {
        setIsLoading(false);
      }
    }
  };
  fetchRandevular();
}, []);

const [isCanceling, setIsCanceling] = useState(false);
const [userName, setUserName] = useState("");
const [appointments, setAppointments] = useState<any[]>([]);

const handleModalIptal = async () => {
  if (!seciliRandevu) return;
  
  // Çeviri yapısı window.confirm içerisine eklendi
  const eminMi = window.confirm(
    t('randevuIptalOnay') || "Randevunuzu iptal etmek istediğinize emin misiniz?\n\n(Bu işlem geri alınamaz!)"
  );

  if (!eminMi) return; 
  setIsCanceling(true); 
  
  try {
    const response = await fetch('/api/randevu-iptal', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appointment_id: seciliRandevu.id,
        doctor_id: seciliRandevu.doctor_id, // 👈👈 السر هون! تأكدي إنها doctor_id مو doktor_id
        tarih: seciliRandevu.tarih,
        saat: seciliRandevu.saat,
        patient_name: userName 
      })
    });

    if (response.ok) {
      // Çeviri yapısı alert içerisine eklendi
      alert(t('randevuIptalBasarili') || "Randevunuz başarıyla iptal edildi.");
      
      setAppointments(prev => prev.filter(r => String(r.id) !== String(seciliRandevu.id)));
      
      // إغلاق النافذة المنبثقة
      setSeciliRandevu(null);
    } else {
      // Çeviri yapısı hata alert içerisine eklendi
      alert(t('randevuIptalHata') || "Bir hata oluştu, randevu iptal edilemedi.");
    }
  } catch (error) {
    console.error("İptal işlemi başarısız:", error);
  } finally {
    setIsCanceling(false);
  }
};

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
            <CalendarClock size={20} />
          </div>
          <h1 className="text-xl md:text-2xl font-black text-primary tracking-tight">
            {t('aktifRandevularimBaslik') || "Aktif Randevularım"}
          </h1>
        </div>
        <p className="text-muted-foreground font-medium text-xs md:text-sm max-w-[280px] md:max-w-none text-center">
          {t('aktifRandevularimAciklama') || "Gelecek tarihlerdeki planlanmış hastane muayeneleriniz."}
        </p>
      </div>

      <Card className="rounded-[2.5rem] border-border shadow-sm overflow-hidden bg-card">
        {isLoading ? (
          <div className="p-10 text-center text-primary font-bold text-sm animate-pulse flex flex-col items-center gap-2">
            <Clock className="animate-spin text-primary/50" size={24} />
            {t('aktifRandevularYukleniyor') || "Aktif randevularınız yükleniyor..."}
          </div>
        ) : aktifRandevular.length === 0 ? (
          <div className="p-16 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <CalendarX size={32} className="text-muted-foreground opacity-50" />
            </div>
            <h3 className="text-lg font-black text-foreground mb-2">
              {t('aktifRandevuBulunamadi') || "Aktif Randevu Bulunamadı"}
            </h3>
            <p className="text-muted-foreground font-medium text-sm max-w-sm mb-6">
              {t('aktifRandevuBulunamadiAciklama') || "Şu anda planlanmış gelecek bir randevunuz bulunmamaktadır."}
            </p>
            <Link href="/hasta/randevu-al">
              <Button className="rounded-xl font-bold px-6 bg-primary hover:bg-primary/90 text-primary-foreground h-10">
                {t('yeniRandevuAlButon') || "Yeni Randevu Al"}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto p-4 md:p-8">
            <table className="w-full border-separate border-spacing-y-3">
              <thead>
                <tr className="text-muted-foreground text-[10px] font-black uppercase tracking-[3px] text-left rtl:text-right">
                  <th className="px-5 pb-2">{t('tarihSaatTablo') || "Tarih & Saat"}</th>
                  <th className="px-5 pb-2">{t('doktorBilgisiTablo') || "Doktor Bilgisi"}</th>
                  <th className="px-5 pb-2">{t('hastaneTablo') || "Hastane"}</th>
                  <th className="px-5 pb-2">{t('durumTablo') || "Durum"}</th>
                  <th className="px-5 pb-2 text-right rtl:text-left">{t('islemTablo') || "İşlem"}</th>
                </tr>
              </thead>
              <tbody>
                {aktifRandevular.map((randevu) => (
                  <tr key={randevu.id} className="bg-primary/5 hover:bg-primary/10 transition-all rounded-2xl border border-primary/10">
                    <td className="px-5 py-4 text-sm font-black text-foreground rounded-l-2xl rtl:rounded-l-none rtl:rounded-r-2xl border-y border-l rtl:border-l-0 rtl:border-r border-primary/10">
                      {randevu.tarih} <span className="text-primary ml-2 rtl:mr-2 rtl:ml-0 text-xs">{randevu.saat}</span>
                    </td>
                    <td className="px-5 py-4 border-y border-primary/10">
                      <p className="font-bold text-foreground text-sm">Dr. {randevu.doktor}</p>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">{t(randevu.poliklinik) || randevu.poliklinik}</p>
                    </td>
                    <td className="px-5 py-4 border-y border-primary/10">
                      <div className="flex items-center gap-2">
                        <Building2 size={14} className="text-emerald-500" />
                        <span className="text-xs font-bold text-foreground/80">
                          {t(randevu.hastane) || randevu.hastane || t('devletHastanesi') || "Devlet Hastanesi"}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 border-y border-primary/10">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full">
                        {t(randevu.durum?.toLowerCase()) || randevu.durum || t('onaylandi') || "Onaylandı"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right rtl:text-left rounded-r-2xl rtl:rounded-r-none rtl:rounded-l-2xl border-y border-r rtl:border-r-0 rtl:border-l border-primary/10">
                      <Button 
                        variant="ghost"
                        size="sm"
                        onClick={() => setSeciliRandevu(randevu)}
                        className="rounded-xl font-bold text-primary hover:bg-primary/20 text-xs h-8 bg-background"
                      >
                        {t('detaylarButon') || "Detaylar"} <ChevronRight size={14} className="ml-1 rtl:mr-1 rtl:ml-0 rtl:rotate-180"/>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* نافذة إظهار تفاصيل الموعد */}
      <Dialog open={!!seciliRandevu} onOpenChange={(isOpen) => { if (!isOpen) setSeciliRandevu(null); }}>
        {seciliRandevu && (
          <DialogContent className="sm:max-w-[450px] rounded-[2rem] border-border shadow-2xl bg-card p-6 md:p-8">
            <DialogTitle className="text-xl font-black mb-5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <CalendarClock size={16} />
              </div> 
              {t('randevuDetayiBaslik') || "Randevu Detayı"}
            </DialogTitle>
            
            <div className="space-y-3">
              <div className="bg-muted/50 border border-border p-4 rounded-2xl flex justify-between items-center">
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">{t('tarihSaatTablo') || "Tarih & Saat"}</p>
                  <p className="font-bold text-foreground text-sm">{seciliRandevu.tarih} <span className="text-primary ml-1 rtl:mr-1 rtl:ml-0">{seciliRandevu.saat}</span></p>
                </div>
                <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-none text-[10px] uppercase font-bold">
                  {t(seciliRandevu.durum?.toLowerCase()) || seciliRandevu.durum || t('onaylandi') || "Onaylandı"}
                </Badge>
              </div>

              <div className="bg-muted/50 border border-border p-4 rounded-2xl">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">{t('doktorBilgisiTablo') || "Doktor Bilgisi"}</p>
                <div className="flex items-center gap-2">
                  <Stethoscope size={16} className="text-primary/70" />
                  <p className="font-bold text-foreground text-sm">
                    Dr. {seciliRandevu.doktor} <span className="text-xs font-medium text-muted-foreground ml-1 rtl:mr-1 rtl:ml-0">({t(seciliRandevu.poliklinik) || seciliRandevu.poliklinik})</span>
                  </p>
                </div>
              </div>

              <div className="bg-primary/5 border border-primary/20 p-4 rounded-2xl">
                <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-2 flex items-center gap-1">
                  <FileText size={12} /> {t('bilgilendirmeBaslik') || "Bilgilendirme"}
                </p>
                <p className="text-xs font-medium text-foreground leading-relaxed">
                  {t('randevuBilgilendirmeMetni') || "Lütfen randevu saatinizden 15 dakika önce hastanede bulununuz. Muayene sonrasında doktor notları burada görüntülenecektir."}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-end">
              {seciliRandevu.durum?.toLowerCase() === 'bekliyor' && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleModalIptal}
                  disabled={isCanceling}
                  className="rounded-xl font-bold px-5 h-9 text-xs border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                >
                  {isCanceling ? (t('iptalEdiliyor') || "İptal Ediliyor...") : (t('iptalEtButon') || "İptal Et")}
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => setSeciliRandevu(null)} className="rounded-xl font-bold px-6 h-9 text-xs border-border text-foreground hover:bg-muted">
                {t('kapatButon') || "Kapat"}
              </Button>
            </div>
            
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}