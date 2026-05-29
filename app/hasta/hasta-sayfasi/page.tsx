"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  CalendarDays, CalendarPlus, Activity, Clock, 
  MapPin, Stethoscope, ChevronRight, X, FileText
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { LanguageSwitcher } from "@/components/LanguageSwitcher"; // تأكدي من المسار
import { useLanguage } from "@/context/LanguageContext"

export default function HastaPaneli() {
  const [userName, setUserName] = useState("");
  const [appointments, setAppointments] = useState<any[]>([]);
  const [gecmisSayisi, setGecmisSayisi] = useState(0);
  const [doktorNotuSayisi, setDoktorNotuSayisi] = useState(0); // 🌟 تم التغيير لعدد ملاحظات الطبيب
  const [isLoading, setIsLoading] = useState(true);
  const [seciliRandevu, setSeciliRandevu] = useState<any>(null);
  const { t, locale } = useLanguage();
  const [yakinHastaneler, setYakinHastaneler] = useState([]);
  const [isCanceling, setIsCanceling] = useState(false);

  useEffect(() => {
    // 1. طلب موقع المريض بمجرد تحميل الصفحة في الخلفية
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        
        try {
          const response = await fetch(`/api/hospitals/nearby?lat=${latitude}&lng=${longitude}`);
          const data = await response.json();
          
          localStorage.setItem("yakinHastaneler", JSON.stringify(data));
          setYakinHastaneler(data);
        } catch (error) {
          console.error("Yakın hastaneler yüklenirken hata oluştu:", error);
        }
      });
    }
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const user = JSON.parse(storedUser);
      setUserName(user.name);

      const fetchRandevular = async () => {
        try {
          const res = await fetch(`/api/hasta-randevulari?patient_id=${user.id}`);
          if (res.ok) {
            const data = await res.json();
            const simdi = new Date();
            const y = simdi.getFullYear();
            const m = String(simdi.getMonth() + 1).padStart(2, '0');
            const d = String(simdi.getDate()).padStart(2, '0');
            const bugunTarih = `${y}-${m}-${d}`;
            const suAnkiDakika = simdi.getHours() * 60 + simdi.getMinutes();
            
            // فلترة المواعيد القادمة
            const gelecek = data.filter((r: any) => {
              if (r.durum !== 'Bekliyor') return false;
              if (r.tarih > bugunTarih) return true;
              if (r.tarih === bugunTarih) {
                const [rSaat, rDakika] = r.saat.split(':').map(Number);
                const randevuDakika = rSaat * 60 + rDakika;
                return randevuDakika >= (suAnkiDakika - 5); 
              }
              return false;
            });

            gelecek.sort((a: any, b: any) => {
              if (a.tarih !== b.tarih) {
                return a.tarih.localeCompare(b.tarih);
              }
              return a.saat.localeCompare(b.saat);
            });

            // فلترة المواعيد السابقة
            const gecmis = data.filter((r: any) => {
              const status = r.durum;
              return status === 'Tamamlandı' || status === 'Kaçırıldı' || r.tarih < bugunTarih;
            });

            // 🌟 فلترة المواعيد التي تحتوي على ملاحظات من الطبيب
            const doktorNotlari = data.filter((r: any) => r.doktor_notu && r.doktor_notu.trim() !== "");

            setAppointments(gelecek);
            setGecmisSayisi(gecmis.length); 
            setDoktorNotuSayisi(doktorNotlari.length); // 🌟 تعيين رقم الملاحظات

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

  // تحديد لغة العرض للتواريخ
  const isArabic = t('kapat') === 'إغلاق'; 
  const isEnglish = t('kapat') === 'Close';
  const yerelDilKodu = isArabic ? 'ar-EG' : isEnglish ? 'en-US' : 'tr-TR';

  const bugununTarihi = new Intl.DateTimeFormat(yerelDilKodu, {
    day: 'numeric', month: 'long', year: 'numeric', weekday: 'long'
  }).format(new Date());

  const formatTarihBadge = (tarihStr: string) => {
    if (!tarihStr) return { gun: "00", ay: "---" };
    
    const aylarTR = ["OCA", "ŞUB", "MAR", "NİS", "MAY", "HAZ", "TEM", "AĞU", "EYL", "EKİ", "KAS", "ARA"];
    const aylarEN = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    const aylarAR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    
    const aktifAylar = isArabic ? aylarAR : isEnglish ? aylarEN : aylarTR;
    
    const [yil, ay, gun] = tarihStr.split("-");
    return { gun, ay: aktifAylar[parseInt(ay) - 1] };
  };

  const handleIptalSuccess = (iptalEdilenId: number) => {
    setAppointments(prev => prev.filter(r => r.id !== iptalEdilenId));
  };

  const handleModalIptal = async () => {
    if (!seciliRandevu) return;
    
    const onayMetni = t('randevuIptalOnaySorusu') || "Randevunuzu iptal etmek istediğinize emin misiniz?\n\n(Bu işlem geri alınamaz!)";
    const eminMi = window.confirm(onayMetni);

    if (!eminMi) return; 
    setIsCanceling(true); 
    
    try {
      const response = await fetch('/api/randevu-iptal', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointment_id: seciliRandevu.id,
          doctor_id: seciliRandevu.doctor_id, 
          tarih: seciliRandevu.tarih,
          saat: seciliRandevu.saat,
          patient_name: userName 
        })
      });

      if (response.ok) {
        alert(t('randevuIptalBasariliAlert') || "Randevunuz başarıyla iptal edildi.");
        setAppointments(prev => prev.filter(r => r.id !== seciliRandevu.id));
        setSeciliRandevu(null);
      } else {
        alert(t('hataRandevuIptalEdilemedi') || "Bir hata oluştu, randevu iptal edilemedi.");
      }
    } catch (error) {
      console.error("İptal işlemi başarısız:", error);
    } finally {
      setIsCanceling(false);
    }
  };
  return (
    <div className="p-6 md:p-10 space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-32">
  <div className="relative overflow-hidden bg-card p-8 md:p-10 rounded-[2.5rem] border border-border shadow-lg flex flex-col md:flex-row justify-between items-center gap-8 group transition-colors">
    <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-primary opacity-10 rounded-full blur-3xl group-hover:opacity-20 transition-opacity duration-700 pointer-events-none"></div>
    
    <div className="relative z-10 w-full md:w-auto">
      <h1 className="text-2xl md:text-3xl font-black text-foreground mb-3 tracking-tight">
        {t('saglikliGunler') || "Sağlıklı Günler"}, <span className="text-primary">{userName.split(' ')[0] || (t('degerliHastamiz') || "Değerli Hastamız")}</span>
      </h1>
      <p className="text-muted-foreground text-sm font-medium flex items-center gap-2 bg-muted/50 w-fit px-4 py-2 rounded-full border border-border backdrop-blur-sm">
        <CalendarDays size={16} className="text-primary"/> 
        {/* Dinamik dil destekli tarih lokalizasyonu */}
        {new Intl.DateTimeFormat(
    (t('kapat') || "Kapat") === 'إغلاق' 
      ? 'ar-EG' 
      : (t('kapat') || "Kapat") === 'Close' 
        ? 'en-US' 
        : 'tr-TR', 
    { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' }
  ).format(new Date())}
      </p>
    </div>
    
    <div className="relative z-10 w-full md:w-auto">
      <Link href="/hasta/randevu-al">
        <Button className="w-full md:w-auto h-14 px-8 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-black text-lg shadow-xl shadow-primary/25 hover:shadow-primary/40 transition-all hover:-translate-y-1 gap-2">
          <CalendarPlus size={25} /> {t('randevuAl') || "Yeni Randevu Al"}
        </Button>
      </Link>
    </div>
  </div>

  {/* İstatistik Özet Kartları */}
  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 rounded-3xl border-border bg-card shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Activity size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-muted-foreground uppercase">{t('aktifrandevular') || "Aktif Randevular"}</p>
            <p className="text-2xl font-black text-foreground text-center md:text-center ">
              {isLoading ? "..." : appointments.length}
            </p>
          </div>
        </Card>
        
        {/* بطاقة المواعيد السابقة */}
        <Card className="p-6 rounded-3xl border-border bg-card shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <Stethoscope size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-muted-foreground uppercase">{t('gecmismuayene') || "Geçmiş Muayene"}</p>
            <p className="text-2xl font-black text-foreground text-center md:text-center ">
              {isLoading ? "..." : gecmisSayisi}
            </p>
          </div>
        </Card>
        
        {/* 🌟 بطاقة ملاحظات الطبيب الجديدة */}
        <Card className="p-6 rounded-3xl border-border bg-card shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
            <FileText size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-muted-foreground uppercase">{t('doktorNotlari') || "Doktor Notları"}</p>
            <p className="text-2xl font-black text-foreground text-center md:text-center">
              {isLoading ? "..." : doktorNotuSayisi}
            </p>
          </div>
        </Card>
      </div>

  {/* Yaklaşan Randevular Listesi */}
  <div className="space-y-4">
    <div className="flex justify-between items-center px-2">
      <h2 className="text-2xl font-black text-foreground tracking-tight">{t('yaklasanrandevulariniz') || "Yaklaşan Randevularınız"}</h2>
      <Link href="/hasta/randevularim" className="text-primary font-bold text-sm hover:underline">{t('tumunugor') || "Tümünü Gör"}</Link>
    </div>

    {isLoading ? (
      <div className="h-40 flex items-center justify-center text-primary font-bold animate-pulse">
        {t('randevularYukleniyor') || "Randevularınız yükleniyor..."}
      </div>
    ) : appointments.length === 0 ? (
      <Card className="p-10 rounded-3xl border-dashed border-2 border-border bg-transparent flex flex-col items-center justify-center text-center">
        <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
          <CalendarDays size={40} className="text-muted-foreground opacity-50" />
        </div>
        <p className="text-foreground font-bold text-lg">
          {t('yaklasanRandevuYok') || "Yaklaşan randevunuz bulunmuyor."}
        </p>
        <p className="text-muted-foreground text-sm mt-1 mb-6">
          {t('saglikHatirlatmasi') || "Sağlığınız için düzenli kontrollerinizi ihmal etmeyin."}
        </p>
        <Link href="/hasta/randevu-al">
          <Button variant="outline" className="rounded-xl border-primary text-primary hover:bg-primary/10 font-bold h-12 px-6">
            {t('randevuAl') || "Yeni Randevu Al"}
          </Button>
        </Link>
      </Card>
    ) : (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {appointments.map((app) => {
          const tarihRozeti = formatTarihBadge(app.tarih);
          return (
            <Card key={app.id} className="p-6 rounded-[2rem] border-border bg-card shadow-md hover:shadow-xl transition-all group">
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex flex-col items-center justify-center font-black">
                    <span className="text-xl leading-none">{tarihRozeti.gun}</span>
                    <span className="text-[10px] uppercase tracking-widest mt-1">{tarihRozeti.ay}</span>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-foreground">{app.saat}</p>
                    <Badge className={`mt-1 font-bold uppercase text-[10px] border-none ${
                      app.durum === 'Onaylandı' || app.durum === 'Bekliyor' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    }`}>
                      {t(app.durum) || app.durum || t('Onaylandı')}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="space-y-3 bg-muted/50 p-4 rounded-2xl">
                <div className="flex items-center gap-3 text-sm">
                  <Stethoscope size={16} className="text-primary" />
                  <span className="font-bold text-foreground">Dr. {app.doktor}</span>
                  <span className="text-muted-foreground text-xs uppercase tracking-wider">• {t(app.poliklinik) || app.poliklinik}</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-muted-foreground font-medium">
                  <MapPin size={16} className="text-primary/70" />
                  {t(app.hastane) || app.hastane || t('hastaneBilgisiMevcutDegil')}
                </div>
              </div>
              <Button 
                onClick={() => setSeciliRandevu(app)}
                className="w-full mt-4 bg-background border border-border text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary rounded-xl h-12 font-bold transition-all group-hover:shadow-md flex justify-between px-6"
              >
                {t('randevuDetayiButon') || "Randevu Detayı"} <ChevronRight size={18} className="rtl:rotate-180" />
              </Button>
            </Card>
          );
        })}
      </div>
    )}
  </div>

  {/* Randevu Detayları Modalı */}
  <Dialog open={!!seciliRandevu} onOpenChange={(isOpen) => { if (!isOpen) setSeciliRandevu(null); }}>
    {seciliRandevu && (
      <DialogContent className="sm:max-w-[450px] rounded-[2rem] border-border shadow-2xl bg-card p-6 md:p-8">
        <DialogTitle className="text-xl font-black mb-5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
            <FileText size={16} />
          </div> 
          {t('randevuDetaylariBaslik') || "Randevu Detayları"}
        </DialogTitle>
        
        <div className="space-y-3">
          <div className="bg-muted/50 border border-border p-4 rounded-2xl flex justify-between items-center">
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">{t('tarihveSaatEtiketi') || "Tarih & Saat"}</p>
              <p className="font-bold text-foreground text-sm">{seciliRandevu.tarih} <span className="text-primary ml-1">{seciliRandevu.saat}</span></p>
            </div>
            <Badge className="bg-primary/10 text-primary border-none text-[10px] uppercase font-bold">
              {t(seciliRandevu.durum) || seciliRandevu.durum || t('Bekliyor')}
            </Badge>
          </div>

          <div className="bg-muted/50 border border-border p-4 rounded-2xl">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">{t('tabloDoktor') || "Doktor"}</p>
            <p className="font-bold text-foreground text-sm">
              Dr. {seciliRandevu.doktor} <span className="text-xs font-medium text-muted-foreground ml-1">({t(seciliRandevu.poliklinik) || seciliRandevu.poliklinik})</span>
            </p>
          </div>

          <div className="bg-primary/5 border border-primary/20 p-4 rounded-2xl">
            <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-2 flex items-center gap-1">
              <FileText size={12} /> {t('doktorNotuReceteEtiketi') || "Doktor Notu / Reçete"}
            </p>
            <div className="max-h-[150px] overflow-y-auto pr-2 custom-scrollbar">
              <p className="text-xs font-medium text-foreground leading-relaxed whitespace-pre-wrap">
                {seciliRandevu.durum === 'Tamamlandı' 
                ? (seciliRandevu.not || t('doktorNotuGirmemisFallback') || "Doktor henüz bir not girişi yapmamıştır.") 
                : (t('muayeneHenuzGerceklesmediFallback') || "Muayene henüz gerçekleşmediği için doktor notu bulunmamaktadır. Lütfen randevu saatinizde hastanede olunuz.")
              }
              </p>
            </div>
          </div>
        </div>
        
        <div className="mt-6 flex justify-end gap-3">
          {seciliRandevu.durum === 'Bekliyor' && (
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
          
          <Button 
            size="sm" 
            onClick={() => setSeciliRandevu(null)} 
            className="rounded-xl font-bold px-6 h-9 text-xs"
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