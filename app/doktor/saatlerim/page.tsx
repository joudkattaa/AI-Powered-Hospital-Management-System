"use client";

import { useState, useEffect } from "react";
import { 
  CalendarDays, Clock, Save, CheckCircle2, AlertCircle, CalendarClock 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const STANDART_SAATLER = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", 
  "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00"
];

export default function CalismaSaatlerim() {
  const [doktorId, setDoktorId] = useState<number | null>(null);
  const [secilenTarih, setSecilenTarih] = useState("");
  const [seciliSaatler, setSeciliSaatler] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [mesaj, setMesaj] = useState({ tip: "", metin: "" });

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const user = JSON.parse(storedUser);
      setDoktorId(user.id);
    }
    const bugun = new Date().toISOString().split('T')[0];
    setSecilenTarih(bugun);
  }, []);
  const toggleSaat = (saat: string) => {
    if (seciliSaatler.includes(saat)) {
      setSeciliSaatler(seciliSaatler.filter(s => s !== saat));
    } else {
      setSeciliSaatler([...seciliSaatler, saat].sort());
    }
  };

  const tumunuSec = () => setSeciliSaatler([...STANDART_SAATLER]);
  const tumunuTemizle = () => setSeciliSaatler([]);

  const handleKaydet = async () => {
    if (!secilenTarih) {
      setMesaj({ tip: "hata", metin: "Lütfen bir tarih seçiniz." });
      return;
    }
    if (seciliSaatler.length === 0) {
      setMesaj({ tip: "hata", metin: "Lütfen en az bir çalışma saati seçiniz." });
      return;
    }

    setIsLoading(true);
    setMesaj({ tip: "", metin: "" });

    try {
      const response = await fetch('/api/doktor-saat-ekle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doktor_id: doktorId,
          tarih: secilenTarih,
          saatler: seciliSaatler
        })
      });

      if (!response.ok) {
        throw new Error("Kaydetme başarısız.");
      }
      
      setMesaj({ tip: "basari", metin: `${secilenTarih} tarihi için ${seciliSaatler.length} adet randevu saati başarıyla oluşturuldu!` });
      
    } catch (error) {
      setMesaj({ tip: "hata", metin: "Saatler kaydedilirken bir hata oluştu." });
    } finally {
      setIsLoading(false);
      setTimeout(() => setMesaj({ tip: "", metin: "" }), 4000);
    }
  };
  const bugununTarihi = new Date().toISOString().split('T')[0];

  return (
    <div className="p-6 md:p-10 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 max-w-5xl mx-auto">
      
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
          <CalendarClock size={28} />
        </div>
        <div>
          <h1 className="text-3xl font-black text-foreground tracking-tight">Çalışma Saatlerim</h1>
          <p className="text-muted-foreground font-medium text-sm">
            Hastalarınızın randevu alabilmesi için müsait olduğunuz tarih ve saatleri belirleyin.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="p-8 rounded-[2rem] border-border bg-card shadow-sm h-fit lg:col-span-1">
          <h3 className="text-lg font-black text-foreground mb-4 flex items-center gap-2">
            <CalendarDays className="text-primary" size={20} /> Tarih Seçimi
          </h3>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1 mb-2 block">İşlem Yapılacak Tarih</label>
              <Input 
                type="date" 
                value={secilenTarih} 
                min={bugununTarihi}
                onChange={(e) => setSecilenTarih(e.target.value)}
                className="h-14 rounded-2xl px-4 bg-background border-primary/30 focus-visible:ring-primary font-bold text-foreground cursor-pointer" 
              />
            </div>
            <p className="text-xs text-muted-foreground font-medium bg-muted p-4 rounded-xl border border-border">
              💡 Seçtiğiniz tarihteki mevcut saatlerinizi sağ taraftan yönetebilirsiniz.
            </p>
          </div>
        </Card>
        <Card className="p-8 rounded-[2rem] border-border bg-card shadow-sm lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h3 className="text-lg font-black text-foreground flex items-center gap-2">
              <Clock className="text-primary" size={20} /> Müsait Saatler
            </h3>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={tumunuSec} className="rounded-xl text-xs font-bold h-9">Tümünü Seç</Button>
              <Button variant="ghost" size="sm" onClick={tumunuTemizle} className="rounded-xl text-xs font-bold h-9 text-destructive hover:bg-destructive/10">Temizle</Button>
            </div>
          </div>

          {!secilenTarih ? (
            <div className="h-48 rounded-2xl border border-dashed border-border flex flex-col items-center justify-center bg-muted/30 text-muted-foreground">
              <CalendarDays size={40} className="mb-2 opacity-50" />
              <p className="font-bold">Önce sol taraftan bir tarih seçiniz.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {STANDART_SAATLER.map((saat) => {
                const isSelected = seciliSaatler.includes(saat);
                return (
                  <Button 
                    key={saat}
                    variant={isSelected ? "default" : "outline"}
                    onClick={() => toggleSaat(saat)}
                    className={`h-12 rounded-xl font-black text-sm transition-all duration-300 ${isSelected ? "bg-primary text-primary-foreground shadow-md scale-105" : "border-border text-muted-foreground hover:border-primary/50 hover:text-primary"}`}
                  >
                    {saat}
                  </Button>
                );
              })}
            </div>
          )}
          {mesaj.metin && (
            <div className={`mt-6 p-4 rounded-2xl flex items-center gap-3 font-bold text-sm animate-in zoom-in-95 duration-300 ${mesaj.tip === 'basari' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-destructive/10 text-destructive border border-destructive/20'}`}>
              {mesaj.tip === 'basari' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
              {mesaj.metin}
            </div>
          )}
          <div className="mt-8 flex justify-end">
             <Button 
               onClick={handleKaydet}
               disabled={isLoading || !secilenTarih}
               className="h-14 px-8 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-black text-base shadow-xl shadow-primary/20 transition-all gap-2"
             >
               {isLoading ? "Kaydediliyor..." : <><Save size={20} /> Çalışma Saatlerini Kaydet</>}
             </Button>
          </div>
        </Card>

      </div>
    </div>
  );
}