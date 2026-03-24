"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Search, Archive, CalendarDays, Activity, 
  ChevronLeft, FileText, UserCircle, History
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export default function RandevuArsivi() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const user = JSON.parse(storedUser);

      const fetchRandevular = async () => {
        try {
          const res = await fetch(`/api/doktor-randevulari?doktor_id=${user.id}`);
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

  const getInitials = (name: string) => {
    if (!name) return "H";
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const filteredAndArchivedAppointments = appointments.filter((app: any) => {
    if (searchTerm && !app.hasta.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    if (app.durum === 'Tamamlandı') return true;

    const bugun = new Date().toISOString().split('T')[0];
    if (app.tarih < bugun) return true;

    // إذا كان الموعد اليوم، نرى إن كان قد فات وقته بـ 60 دقيقة
    if (app.tarih === bugun) {
      const simdi = new Date();
      const suAnkiSaat = simdi.getHours();
      const suAnkiDakika = simdi.getMinutes();
      
      if (!app.saat) return false;
      const [randevuSaati, randevuDakikasi] = app.saat.split(':').map(Number);
      const gecenSure = (suAnkiSaat * 60 + suAnkiDakika) - (randevuSaati * 60 + randevuDakikasi);

      if (app.durum === 'Bekliyor' && gecenSure > 60) return true;
    }
    return false;
  });

  return (
    <div className="p-6 md:p-10 space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-32">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <Link href="/doktor">
            <Button variant="ghost" className="mb-2 -ml-4 text-muted-foreground hover:text-primary transition-colors">
              <ChevronLeft size={20} className="mr-1" /> Panele Dön
            </Button>
          </Link>
          <h1 className="text-3xl md:text-4xl font-black text-foreground flex items-center gap-3">
            <Archive className="text-primary" size={36} /> Randevu Arşivi
          </h1>
          <p className="text-muted-foreground mt-2 font-medium">
            Geçmiş, tamamlanan veya kaçırılan tüm randevu kayıtlarınız.
          </p>
        </div>
        <div className="relative w-full md:w-80">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input 
            type="text" 
            placeholder="Hasta adı ile ara..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-14 pl-12 pr-4 bg-card border-2 border-border text-foreground rounded-2xl text-sm focus:border-primary focus:ring-4 ring-primary/10 outline-none transition-all font-medium shadow-sm"
          />
        </div>
      </div>

      {/* 2. Archive List */}
      <Card className="rounded-[2.5rem] border-border shadow-lg overflow-hidden bg-card">
        <div className="overflow-x-auto p-4 md:p-8 bg-card min-h-[400px]">
          {isLoading ? (
             <div className="flex flex-col items-center justify-center h-full pt-20 text-muted-foreground">
                <Activity size={40} className="animate-pulse text-primary/50 mb-4" />
                <p className="font-bold">Arşiv yükleniyor...</p>
             </div>
          ) : filteredAndArchivedAppointments.length === 0 ? (
             <div className="flex flex-col items-center justify-center h-full pt-20 text-center">
                <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                  <Archive size={40} className="text-muted-foreground opacity-50" />
                </div>
                <h3 className="text-xl font-black text-foreground mb-2">Arşiv Boş</h3>
                <p className="text-muted-foreground font-medium max-w-sm">
                  Arşivinizde henüz tamamlanmış veya kaçırılmış bir randevu bulunmuyor.
                </p>
             </div>
          ) : (
            <table className="w-full border-separate border-spacing-y-3">
              <thead>
                <tr className="text-muted-foreground text-[10px] font-black uppercase tracking-[3px] text-left">
                  <th className="px-6 pb-2">Tarih & Saat</th>
                  <th className="px-6 pb-2">Hasta</th>
                  <th className="px-6 pb-2">Durum</th>
                  <th className="px-6 pb-2 text-right">Detaylar</th>
                </tr>
              </thead>
              <tbody>
                {filteredAndArchivedAppointments.map((app: any) => {
                  const isMissed = app.durum === 'Bekliyor';
                  return (
                    <tr key={app.id} className="bg-muted/30 hover:bg-muted/80 transition-all rounded-3xl group">
                      <td className="px-6 py-5 font-black text-foreground tabular-nums rounded-l-3xl">
                        <div className="flex items-center gap-3">
                          <CalendarDays size={18} className="text-muted-foreground" />
                          <div>
                            <p className="text-sm font-bold">{app.tarih}</p>
                            <p className="text-xs text-muted-foreground">{app.saat}</p>
                          </div>
                        </div>
                      </td>
                      
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-black">
                            {getInitials(app.hasta)}
                          </div>
                          <div>
                            <p className="font-bold text-sm">{app.hasta}</p>
                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{app.poliklinik}</p>
                          </div>
                        </div>
                      </td>
                      
                      <td className="px-6 py-5">
                        {isMissed ? (
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-red-500"></span>
                            <span className="text-xs font-bold text-red-600 uppercase tracking-wider bg-red-500/10 px-3 py-1 rounded-full">Kaçırıldı (Gelmedi)</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider bg-emerald-500/10 px-3 py-1 rounded-full">Tamamlandı</span>
                          </div>
                        )}
                      </td>

                      <td className="px-6 py-5 text-right rounded-r-3xl">
                        <Button 
                          variant="ghost"
                          onClick={() => setSelectedAppointment(app)}
                          className="rounded-xl font-bold hover:bg-primary/10 hover:text-primary transition-all text-muted-foreground"
                        >
                          <FileText size={18} className="mr-2" /> Raporu Gör
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {/* نافذة عرض تفاصيل الأرشيف */}
      <Dialog open={!!selectedAppointment} onOpenChange={(isOpen) => { if (!isOpen) setSelectedAppointment(null); }}>
        {selectedAppointment && (
          <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] p-8 border-border shadow-2xl bg-card">
            <DialogTitle className="text-2xl font-black mb-6 flex items-center gap-3">
              <History className="text-primary" /> Randevu Geçmişi
            </DialogTitle>
            
            <div className="space-y-6">
              <div className="flex items-center gap-4 bg-muted/50 p-4 rounded-2xl border border-border">
                <UserCircle size={40} className="text-primary opacity-50" />
                <div>
                  <p className="font-bold text-lg">{selectedAppointment.hasta}</p>
                  <p className="text-sm text-muted-foreground">{selectedAppointment.tarih} - {selectedAppointment.saat}</p>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-black uppercase text-muted-foreground tracking-widest mb-2 block">
                  Doktor Notu / Sonuç
                </label>
                <div className="bg-muted p-5 rounded-3xl min-h-[100px] text-sm font-medium leading-relaxed">
                  {selectedAppointment.durum === 'Bekliyor' ? (
                    <span className="text-red-500 italic">Hasta randevuya katılmadı. Herhangi bir muayene notu girilmedi.</span>
                  ) : (
                    selectedAppointment.not || <span className="text-muted-foreground italic">Not girilmemiş...</span>
                  )}
                </div>
              </div>

              <Button onClick={() => setSelectedAppointment(null)} className="w-full h-12 rounded-xl font-bold bg-primary hover:bg-primary/90">
                Kapat
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}