"use client";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { History, CalendarX, FileText, ChevronRight,  ArrowLeft, Building2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export default function GecmisRandevular() {
  const [gecmisRandevular, setGecmisRandevular] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [seciliRandevu, setSeciliRandevu] = useState<any>(null);
  const router = useRouter();
  useEffect(() => {
    const fetchRandevular = async () => {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        const patientId = JSON.parse(storedUser).id;
        try {
          const res = await fetch(`/api/hasta-randevulari?patient_id=${patientId}`);
          if (res.ok) {
            const data = await res.json();
            const bugun = new Date().toISOString().split('T')[0];
            let gecmis = data.filter((randevu: any) => 
              randevu.durum === 'Tamamlandı' || 
              randevu.durum === 'Kaçırıldı' || 
              randevu.tarih < bugun
            );
            gecmis.sort((a: any, b: any) => {
              if (b.tarih !== a.tarih) {
                return b.tarih.localeCompare(a.tarih);
              }
              return b.saat.localeCompare(a.saat);
            });
            
            setGecmisRandevular(gecmis);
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

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-700 max-w-5xl mx-auto pb-32">
      <div className="relative flex flex-col items-center justify-center mb-10 mt-2">      
        <div className="absolute left-0 top-0 md:top-1/2 md:-translate-y-1/2">
          <Button 
              variant="ghost" 
              className="rounded-xl hover:bg-muted text-muted-foreground h-12 w-12 p-0"
              onClick={() => {
                
                router.push("/hasta/hasta-sayfasi");
              }}
            >
               <ArrowLeft size={24}/>
            </Button>
        </div>
        <div className="flex flex-row items-center gap-2 text-center px-12 mt-8 md:mt-0">
          <div className="w-10 h-10 rounded-[1rem] bg-primary/10 text-primary flex items-center justify-center mb-1 shadow-sm">
            <History size={20} />
          </div>
          <h1 className="text-xl md:text-2xl font-black text-primary tracking-tight">Geçmiş Randevularım</h1>
        </div>
        <p className="text-muted-foreground font-medium text-xs md:text-sm max-w-[250px] md:max-w-none">
          Daha önce tamamlanmış veya süresi geçmiş muayenelerinizin listesi.
        </p>
      </div>
      <Card className="rounded-[2.5rem] border-border shadow-sm overflow-hidden bg-card">
        {isLoading ? (
          <div className="p-10 text-center text-primary font-bold text-sm animate-pulse">
            Geçmiş randevularınız yükleniyor...
          </div>
        ) : gecmisRandevular.length === 0 ? (
          <div className="p-16 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <CalendarX size={32} className="text-muted-foreground opacity-50" />
            </div>
            <h3 className="text-lg font-black text-foreground mb-2">Geçmiş Randevu Bulunamadı</h3>
            <p className="text-muted-foreground font-medium text-sm max-w-sm">
              Sistemde kayıtlı daha önce gerçekleşmiş bir randevunuz bulunmamaktadır.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto p-4 md:p-8">
            <table className="w-full border-separate border-spacing-y-3">
              <thead>
                <tr className="text-muted-foreground text-[10px] font-black uppercase tracking-[3px] text-left">
                  <th className="px-5 pb-2">Tarih & Saat</th>
                  <th className="px-5 pb-2">Doktor Bilgisi</th>
                  <th className="px-5 pb-2">Hastane</th>
                  <th className="px-5 pb-2">Durum</th>
                  <th className="px-5 pb-2 text-right">Detay</th>
                </tr>
              </thead>
              <tbody>
                {gecmisRandevular.map((randevu) => (
                  <tr key={randevu.id} className="bg-muted/30 hover:bg-muted/80 transition-all rounded-2xl">
                    <td className="px-5 py-4 text-sm font-bold text-foreground rounded-l-2xl">
                      {randevu.tarih} <span className=" text-primary ml-2 text-xs">{randevu.saat}</span>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-foreground text-sm">Dr. {randevu.doktor}</p>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">{randevu.poliklinik}</p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <Building2 size={14} className="text-emerald-500" />
                        <span className="text-xs font-bold text-foreground/80">
                          {randevu.hastane || "Devlet Hastanesi"}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
  {randevu.durum === 'Kaçırıldı' ? (
    <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-red-600 bg-red-500/10 px-3 py-1 rounded-full w-fit">
      <CalendarX size={12} /> Kaçırıldı
    </span>
  ) : (
    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-500/10 px-3 py-1 rounded-full w-fit">
      Tamamlandı
    </span>
  )}
</td>
                    <td className="px-5 py-4 text-right rounded-r-2xl">
                      <Button 
                        variant="ghost"
                        size="sm"
                        onClick={() => setSeciliRandevu(randevu)}
                        className="rounded-xl font-bold text-primary hover:bg-primary/10 text-xs h-8"
                      >
                        Sonucu Gör <ChevronRight size={14} className="ml-1"/>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* نافذة إظهار ملاحظات الدكتور */}
      <Dialog open={!!seciliRandevu} onOpenChange={(isOpen) => { if (!isOpen) setSeciliRandevu(null); }}>
        {seciliRandevu && (
          <DialogContent className="sm:max-w-[450px] rounded-[2rem] border-border shadow-2xl bg-card p-6 md:p-8">
            <DialogTitle className="text-xl font-black mb-5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <FileText size={16} />
              </div> 
              Muayene Sonucu
            </DialogTitle>
            <div className="space-y-4">
              {/* معلومات الدكتور */}
              <div className="bg-muted/50 border border-border p-4 rounded-2xl">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Doktor</p>
                <p className="font-bold text-foreground text-sm">
                  Dr. {seciliRandevu.doktor} <span className="text-xs font-medium text-muted-foreground ml-1">({seciliRandevu.poliklinik})</span>
                </p>
              </div>

              {/* قسم الملاحظات / النتيجة */}
<div className="bg-primary/5 border border-primary/20 p-4 rounded-2xl">
  <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-2 flex items-center gap-1">
    <FileText size={12} /> Doktor Notu / Reçete
  </p>
  <div className="max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
    <p className="text-xs font-medium text-foreground/90 leading-relaxed whitespace-pre-wrap">
      {seciliRandevu.not || "Bu muayene için doktor tarafından henüz bir not girişi yapılmamıştır."}
    </p>
  </div>
</div>
            </div>

            <div className="mt-6 flex justify-end">
              <Button size="sm" onClick={() => setSeciliRandevu(null)} className="rounded-xl font-bold px-6 h-9 text-xs bg-primary text-white hover:bg-primary/90">
                Kapat
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}