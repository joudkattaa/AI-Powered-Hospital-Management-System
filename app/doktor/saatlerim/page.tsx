"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  ChevronLeft, CalendarDays, Clock, Save, CheckCircle2, AlertCircle, CalendarClock, UserCheck 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/context/LanguageContext";

const STANDART_SAATLER = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", 
  "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00"
];

// Yerel saati hassas ayarlayan yardımcı fonksiyon
const getLocalToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function CalismaSaatlerim() {
  const [doktorId, setDoktorId] = useState<number | null>(null);
  const [secilenTarih, setSecilenTarih] = useState("");
  const [seciliSaatler, setSeciliSaatler] = useState<string[]>([]); 
  const [orijinalSaatler, setOrijinalSaatler] = useState<string[]>([]); 
  const [doluSaatler, setDoluSaatler] = useState<string[]>([]); 
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingSaatler, setIsFetchingSaatler] = useState(false);
  const [mesaj, setMesaj] = useState({ tip: "", metin: "" });
  const { t } = useLanguage();

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const user = JSON.parse(storedUser);
      setDoktorId(user.id);
    }
    setSecilenTarih(getLocalToday()); 
  }, []);

  // Tarih değiştiğinde veritabanından saatleri çekme
  useEffect(() => {
    if (!doktorId || !secilenTarih) return;

    const fetchMevcutSaatler = async () => {
      setIsFetchingSaatler(true);
      try {
        const res = await fetch(`/api/uygun-saatler?doktor_id=${doktorId}&tarih=${secilenTarih}`);
        const resRandevular = await fetch(`/api/doktor-randevulari?doktor_id=${doktorId}&tarih=${secilenTarih}`);
        
        if (res.ok) {
          const data = await res.json();
          setOrijinalSaatler(data || []); 
          setSeciliSaatler([]); 
        } else {
          setOrijinalSaatler([]);
          setSeciliSaatler([]);
        }

        if (resRandevular.ok) {
          const dataRandevular = await resRandevular.json();
          setDoluSaatler(dataRandevular || []); 
        } else {
          setDoluSaatler([]);
        }
      } catch (error) {
        setOrijinalSaatler([]);
        setSeciliSaatler([]);
        setDoluSaatler([]);
      } finally {
        setIsFetchingSaatler(false);
      }
    };

    fetchMevcutSaatler();
  }, [doktorId, secilenTarih]);

  const kalanSaatler = STANDART_SAATLER.filter(saat => 
    !orijinalSaatler.includes(saat) && !doluSaatler.includes(saat)
  );

  const toggleSaat = (saat: string) => {
    if (seciliSaatler.includes(saat)) {
      setSeciliSaatler(seciliSaatler.filter(s => s !== saat));
    } else {
      setSeciliSaatler([...seciliSaatler, saat].sort());
    }
  };

  const tumunuSec = () => setSeciliSaatler([...kalanSaatler]); 
  const tumunuTemizle = () => setSeciliSaatler([]); 

  const handleKaydet = async () => {
    if (!secilenTarih) {
      setMesaj({ tip: "hata", metin: t('hataTarihSeciniz') || "Lütfen bir tarih seçiniz." });
      return;
    }
    if (seciliSaatler.length === 0) {
      setMesaj({ tip: "hata", metin: t('hataEnAzBirSaat') || "Lütfen eklenecek en az bir yeni saat seçiniz." });
      return;
    }

    setIsLoading(true);
    setMesaj({ tip: "", metin: "" });

    const guncelTumSaatler = [...orijinalSaatler, ...seciliSaatler].sort();

    try {
      const response = await fetch('/api/doktor-saat-ekle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doktor_id: doktorId,
          tarih: secilenTarih,
          saatler: guncelTumSaatler 
        })
      });

      if (!response.ok) {
        throw new Error("Kaydetme başarısız.");
      }
      
      setMesaj({ 
  tip: "basari", 
  metin: (t('saatEklemeBasariliMsg') || "{{tarih}} tarihi için {{adet}} yeni saat başarıyla eklendi!")
    .replace("{{tarih}}", secilenTarih)
    .replace("{{adet}}", seciliSaatler.length.toString())
});
      setOrijinalSaatler(guncelTumSaatler);
      setSeciliSaatler([]); 
      
    } catch (error) {
      setMesaj({ tip: "hata", metin: t('hataSaatlerKaydedilirken') || "Saatler kaydedilirken bir hata oluştu." });
    } finally {
      setIsLoading(false);
      setTimeout(() => setMesaj({ tip: "", metin: "" }), 4000);
    }
  };

  const bugununTarihi = getLocalToday();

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
            {t('aktifRandevularAciklama') || "Bugün ve gelecekteki randevu saatlerinizi belirleyin."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="p-8 rounded-[2rem] border-border bg-card shadow-sm h-fit lg:col-span-1">
          <h3 className="text-lg font-black text-foreground mb-4 flex items-center gap-2">
            <CalendarDays className="text-primary" size={20} /> {t('tarihSecimiBaslik') || "Tarih Secimi"}
          </h3>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1 mb-2 block">
                {t('islemYapilacakTarihEtiketi') || "Islem Yapilacak Tarih"}
              </label>
              <Input 
                type="date" 
                value={secilenTarih} 
                min={bugununTarihi}
                onChange={(e) => setSecilenTarih(e.target.value)}
                className="h-14 rounded-2xl px-4 bg-background border-primary/30 focus-visible:ring-primary font-bold text-foreground cursor-pointer" 
              />
            </div>
          </div>
        </Card>

        <Card className="p-8 rounded-[2rem] border-border bg-card shadow-sm lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h3 className="text-lg font-black text-foreground flex items-center gap-2">
              <Clock className="text-primary" size={20} /> {t('musaitSaatleriEkleBaslik') || "Musait Saatleri Ekle"}
            </h3>
            {kalanSaatler.length > 0 && !isFetchingSaatler && secilenTarih && (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={tumunuSec} className="rounded-xl text-xs font-bold h-9">
                  {t('tumunuSec') || "Tumunu Sec"}
                </Button>
                <Button variant="ghost" size="sm" onClick={tumunuTemizle} className="rounded-xl text-xs font-bold h-9 text-destructive hover:bg-destructive/10">
                  {t('temizle') || "Temizle"}
                </Button>
              </div>
            )}
          </div>
          
          {!secilenTarih ? (
            <div className="h-48 rounded-2xl border border-dashed border-border flex flex-col items-center justify-center bg-muted/30 text-muted-foreground">
              <CalendarDays size={40} className="mb-2 opacity-50" />
              <p className="font-bold">{t('uyariOnceTarihSecin') || "Once sol taraftan bir tarih seciniz."}</p>
            </div>
          ) : isFetchingSaatler ? (
             <div className="h-48 rounded-2xl border border-dashed border-border flex flex-col items-center justify-center bg-muted/30 text-primary">
               <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mb-4"></div>
               <p className="font-bold text-sm">{t('verilerYukleniyor') || "Verileriniz yukleniyor..."}</p>
             </div>
          ) : (
            <>
              {/* Hastalar Tarafından Alınan Randevular (Kilitli / Kırmızı) */}
              {doluSaatler.length > 0 && (
                <div className="mb-6 p-4 bg-red-50 rounded-2xl border border-red-100 shadow-inner">
                  <p className="text-xs font-black text-red-600 mb-3 flex items-center gap-2 uppercase tracking-wide">
                    <UserCheck size={16} /> {t('aktifRandevularKilitli') || "Aktif Randevular (Kilitli)"}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {doluSaatler.map(saat => (
                      <Badge key={saat} variant="destructive" className="px-3 py-1 font-bold">
                        {saat}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Aktif Olarak Eklenmiş Saatler (Müsait / Yeşil) */}
              {orijinalSaatler.filter(s => !doluSaatler.includes(s)).length > 0 && (
                <div className="mb-6 p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                  <p className="text-xs font-black text-emerald-600 mb-3 flex items-center gap-2 uppercase tracking-wide">
                    <CheckCircle2 size={16} /> {t('aktifEklenmisSaatleriniz') || "Aktif Olarak Eklenmis Saatleriniz"}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {orijinalSaatler.filter(s => !doluSaatler.includes(s)).map(saat => (
                      <Badge key={saat} className="bg-emerald-500/20 text-emerald-700 hover:bg-emerald-500/20 border-none px-3 py-1 font-bold pointer-events-none">
                        {saat}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Seçilebilir Durumdaki Boş Saatler (Mavi / Outline) */}
              {kalanSaatler.length === 0 ? (
                <div className="h-32 rounded-2xl border border-dashed border-emerald-200 flex flex-col items-center justify-center bg-emerald-50/50 text-emerald-600 mt-4">
                  <CheckCircle2 size={32} className="mb-2 opacity-50" />
                  <p className="font-bold">{t('tarihTumSaatlerDolu') || "Bu tarih icin eklenebilecek tum saatler dolu veya kaydedilmis."}</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 mt-4">
                  {kalanSaatler.map((saat) => {
                    const isSelected = seciliSaatler.includes(saat);
                    return (
                      <Button 
                        key={saat}
                        variant={isSelected ? "default" : "outline"}
                        onClick={() => toggleSaat(saat)}
                        disabled={isLoading}
                        className={`h-12 rounded-xl font-black text-sm transition-all duration-300 ${isSelected ? "bg-primary text-primary-foreground shadow-md scale-105" : "border-border text-muted-foreground hover:border-primary/50 hover:text-primary"}`}
                      >
                        {saat}
                      </Button>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {mesaj.metin && (
            <div className={`mt-6 p-4 rounded-2xl flex items-center gap-3 font-bold text-sm animate-in zoom-in-95 duration-300 ${mesaj.tip === 'basari' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-destructive/10 text-destructive border border-destructive/20'}`}>
              {mesaj.tip === 'basari' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
              {t(mesaj.metin) || mesaj.metin}
            </div>
          )}

          <div className="mt-8 flex justify-end">
             <Button 
               onClick={handleKaydet}
               disabled={isLoading || seciliSaatler.length === 0}
               className="h-14 px-8 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-black text-base shadow-xl shadow-primary/20 transition-all gap-2 disabled:opacity-50"
             >
               {isLoading ? (t('ekleniyor') || "Ekleniyor...") : <><Save size={20} /> {t('yeniSaatleriEkleButon') || "Yeni Saatleri Ekle"}</>}
             </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}