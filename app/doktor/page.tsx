"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  CalendarDays, Search, CheckCircle2, ClipboardList, 
  User, Activity, ChevronRight, Stethoscope, Clock, FileText, UserCircle,
  Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"; 

export default function DoktorPaneli() {
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [aiOzetGoster, setAiOzetGoster] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [muayeneNotu, setMuayeneNotu] = useState("");
  const [userName, setUserName] = useState("");

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const user = JSON.parse(storedUser);
      setUserName(user.name);

      const fetchRandevular = async () => {
        const res = await fetch(`/api/doktor-randevulari?doktor_id=${user.id}`);
          if (res.ok) {
            const data = await res.json();
            console.log("API'den Gelen Veri:", data); 
            setAppointments(data);
          }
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

  const updateStatus = async (id: number, newStatus: string, note = "") => {
    try {
      const res = await fetch('/api/randevu-guncelle', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id, durum: newStatus, not: note })
      });

      if (res.ok) {
        setAppointments(prev => prev.map(app => 
          app.id === id ? { ...app, durum: newStatus, not: note || app.not } : app
        ));
        setSelectedAppointment(null);
        setMuayeneNotu(""); 
      }
    } catch (error) {
      console.error("Durum güncellenemedi:", error);
      alert("Bir hata oluştu.");
    }
  };

  const bugununTarihi = new Intl.DateTimeFormat('tr-TR', {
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
              İyi Çalışmalar, <span className="text-primary drop-shadow-sm">Dr. {userName.split(' ')[0] || "Hocam"}</span>
            </h1>
            <p className="text-muted-foreground text-sm font-medium flex items-center gap-2 bg-muted/50 w-fit px-4 py-2 rounded-full border border-border backdrop-blur-sm">
              <CalendarDays size={16} className="text-primary"/> {bugununTarihi}
            </p>
         </div>

         {/* أزرار الوصول السريع (Quick Actions) */}
         <div className="relative z-10 flex flex-wrap gap-3 w-full lg:w-auto">
            <Link href="/doktor/saatlerim" className="flex-1 lg:flex-none">
              <Button className="w-full h-14 px-6 rounded-2xl bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground font-bold shadow-none hover:shadow-xl hover:shadow-primary/25 transition-all gap-2 group/btn border border-primary/20 hover:border-transparent">
                <Clock size={20} className="group-hover/btn:animate-pulse" /> 
                Saat Yönetimi
              </Button>
            </Link>
            
            <Link href="/doktor/profil" className="flex-1 lg:flex-none">
              <Button variant="outline" className="w-full h-14 px-6 rounded-2xl border-border bg-background hover:bg-accent text-foreground font-bold shadow-sm transition-all gap-2">
                <UserCircle size={20} className="text-muted-foreground" /> 
                Profilim
              </Button>
            </Link>
         </div>
      </div>

      {/* 2. إحصائيات سريعة (Stat Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 rounded-3xl border-border bg-card shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <User size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-muted-foreground uppercase">Bekleyen Hasta</p>
            <p className="text-2xl font-black text-foreground">{appointments.filter(a => a.durum === 'Bekliyor').length}</p>
          </div>
        </Card>
        <Card className="p-6 rounded-3xl border-border bg-card shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <CheckCircle2 size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-muted-foreground uppercase">Tamamlanan</p>
            <p className="text-2xl font-black text-foreground">{appointments.filter(a => a.durum === 'Tamamlandı').length}</p>
          </div>
        </Card>
        <Card className="p-6 rounded-3xl border-border bg-card shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <Activity size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-muted-foreground uppercase">Sıradaki Randevu</p>
            <p className="text-xl font-black text-foreground mt-1">
              {appointments.find(a => a.durum === 'Bekliyor')?.saat || "--:--"}
            </p>
          </div>
        </Card>
      </div>

      {/* 3. قائمة المرضى (Vizite Listesi) */}
      <Card className="rounded-[2.5rem] border-border shadow-lg overflow-hidden bg-card transition-colors">
        <div className="p-8 border-b border-border flex flex-col sm:flex-row justify-between items-center gap-4">
           <div>
             <h2 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-3">
               Günlük Vizite Listesi
             </h2>
             <p className="text-sm text-muted-foreground font-medium mt-1">Bugün için planlanan muayeneleriniz.</p>
           </div>
           <div className="flex gap-3 w-full sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input 
                  type="text" 
                  placeholder="Hasta Ara..." 
                  className="w-full h-12 pl-12 pr-4 bg-background border border-input text-foreground rounded-2xl text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all placeholder:text-muted-foreground font-medium"
                />
              </div>
           </div>
        </div>

        <div className="overflow-x-auto p-4 md:p-8 pt-0 bg-card min-h-[300px]">
          {isLoading ? (
             <div className="flex flex-col items-center justify-center h-full pt-10 text-muted-foreground">
                <Activity size={40} className="animate-pulse text-primary/50 mb-4" />
                <p className="font-bold">Randevular yükleniyor...</p>
             </div>
          ) : appointments.length === 0 ? (
             <div className="flex flex-col items-center justify-center h-full pt-10 text-center">
                <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
                  <FileText size={40} className="text-muted-foreground opacity-50" />
                </div>
                <h3 className="text-xl font-black text-foreground mb-2">Henüz Randevunuz Yok</h3>
                <p className="text-muted-foreground font-medium max-w-sm mb-6">
                  Bugün için planlanmış bir randevunuz bulunmamaktadır. Hastaların size ulaşabilmesi için çalışma saatlerinizi belirlediğinizden emin olun.
                </p>
                <Link href="/doktor/saatlerim">
                  <Button className="h-12 px-6 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-md shadow-primary/20 gap-2">
                    <Clock size={18} /> Çalışma Saatlerini Yönet
                  </Button>
                </Link>
             </div>
          ) : (
            <table className="w-full border-separate border-spacing-y-3">
              <thead>
                <tr className="text-muted-foreground text-[10px] font-black uppercase tracking-[3px] text-left">
                  <th className="px-6 pb-2">Zaman</th>
                  <th className="px-6 pb-2">Hasta Profili</th>
                  <th className="px-6 pb-2">Durum</th>
                  <th className="px-6 pb-2 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody>
  {appointments
  .filter((app: any) => {
    if (app.durum === 'Tamamlandı' || app.durum === 'İçeride') return true;

    const bugun = new Date().toISOString().split('T')[0];
    if (app.tarih < bugun) return false;

    if (app.tarih === bugun) {
      const simdi = new Date();
      const suAnkiSaat = simdi.getHours();
      const suAnkiDakika = simdi.getMinutes();
      
      if (!app.saat) return true;
      const [randevuSaati, randevuDakikasi] = app.saat.split(':').map(Number);
      const gecenSure = (suAnkiSaat * 60 + suAnkiDakika) - (randevuSaati * 60 + randevuDakikasi);
      if (app.durum === 'Bekliyor' && gecenSure > 60) return false;
    }
    return true;
  })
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
          <div className="flex items-center gap-2">
            <p className="font-bold text-foreground text-base">{app.hasta}</p>
            {/* 🚨 وسم الاستعجال الذكي */}
            {app.urgency === 'Yüksek' && (
              <span className="bg-red-500/10 text-red-600 text-[9px] px-2 py-0.5 rounded-full font-black animate-bounce">ACİL</span>
            )}
          </div>
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">Pol: {app.poliklinik}</p>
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
            {app.durum}
          </span>
        </div>
        {app.urgency === 'Yüksek' && (
          <p className="text-[9px] text-red-500 font-bold italic truncate max-w-[120px]">AI: Kritik Belirti Tespit Edildi!</p>
        )}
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
  Ai Özet
</Button>

      <Button 
          onClick={() => {
            setSelectedAppointment(app);
            setMuayeneNotu(app.durum === 'Tamamlandı' ? (app.not || app.notes || "") : "");
          }}
          className={`rounded-2xl font-bold h-10 px-5 shadow-none transition-all ${
            app.durum === 'Tamamlandı' 
            ? 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground' 
            : app.urgency === 'Yüksek'
            ? 'bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-500/20'
            : 'bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground group-hover:shadow-lg group-hover:shadow-primary/20'
          }`}
        >
          {app.durum === 'Tamamlandı' ? 'Görüntüle' : 'Muayeneye Al'}
          <ChevronRight size={16} className="ml-2"/>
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
  {/* Ai */}
      <Dialog open={!!selectedAppointment} onOpenChange={(isOpen) => { if (!isOpen) setSelectedAppointment(null); }}>
  {selectedAppointment && (
    <DialogContent className="sm:max-w-[550px] rounded-[2.5rem] p-0 overflow-hidden border-border shadow-2xl bg-card">
      
      <div className="bg-primary p-8 text-primary-foreground relative overflow-hidden">
         <Stethoscope size={100} className="absolute -right-6 -bottom-6 text-primary-foreground opacity-10 rotate-12" />
         <DialogTitle className="text-2xl font-black mb-2 flex items-center gap-3 relative z-10 text-white">
           <Activity /> Muayene Paneli
         </DialogTitle>
         <p className="opacity-90 text-sm font-medium tracking-wide relative z-10 text-white">
           <span className="opacity-70">Hasta:</span> <span className="font-bold">{selectedAppointment.hasta}</span> 
           <span className="mx-2 opacity-50">•</span> 
           <span className="opacity-70">{selectedAppointment.saat}</span>
         </p>
      </div>
      
      <div className="p-8 space-y-6 bg-background">
          <div className="space-y-3">
            <label className="text-[11px] font-black uppercase text-muted-foreground tracking-widest flex items-center gap-2">
               <ClipboardList size={16} className="text-primary"/> Doktor Notları
            </label>
            <textarea 
              className="w-full h-48 bg-muted border-2 border-border rounded-3xl p-5 text-sm focus:border-primary focus:ring-4 ring-primary/10 outline-none transition-all resize-none text-foreground leading-relaxed placeholder:text-muted-foreground font-medium overflow-y-auto custom-scrollbar"
              placeholder="Hastanın şikayetleri, muayene bulguları ve tedavi planını buraya giriniz..."
              value={muayeneNotu}
              onChange={(e) => setMuayeneNotu(e.target.value)}
            ></textarea>
          </div>
          
          <div className="flex gap-4 pt-4">
            <Button variant="outline" onClick={() => setSelectedAppointment(null)} className="flex-1 rounded-2xl font-bold h-14 border-border text-foreground">
              Kapat
            </Button>
            <Button 
              onClick={() => updateStatus(selectedAppointment.id, 'Tamamlandı', muayeneNotu)} 
              className="flex-[2] bg-primary text-white rounded-2xl font-bold h-14 shadow-xl shadow-primary/20 gap-2 transition-all active:scale-[0.98]"
            >
              <CheckCircle2 size={18}/> Kaydet ve Bitir
            </Button>
          </div>
      </div>
    </DialogContent>
  )}
</Dialog>
      <Dialog open={!!aiOzetGoster} onOpenChange={(isOpen) => { if (!isOpen) setAiOzetGoster(null); }}>
  {aiOzetGoster && (
    <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] p-0 overflow-hidden border-border shadow-2xl bg-card">
      
      <div className="bg-gradient-to-r from-amber-500 to-orange-400 p-8 text-white relative overflow-hidden flex items-center gap-5">
        <Sparkles size={120} className="absolute -right-8 -bottom-8 text-white opacity-20 rotate-12" />
        <div className="bg-white/20 p-4 rounded-3xl backdrop-blur-md shadow-inner relative z-10">
          <Sparkles size={32} className="text-white" />
        </div>
        <div className="relative z-10">
          <DialogTitle className="text-2xl font-black mb-1 drop-shadow-md text-white">
            AI Klinik Özeti
          </DialogTitle>
          <p className="opacity-90 text-sm font-medium tracking-wide text-white">
            {aiOzetGoster.hasta} için yapay zeka analizi
          </p>
        </div>
      </div>
      
      <div className="p-8 bg-background">
        {aiOzetGoster.ai_ozet ? (
          <div className="bg-amber-50/50 border border-amber-200 rounded-3xl p-6 shadow-sm overflow-hidden">
            <div className="max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              <p className="text-amber-900 font-medium leading-relaxed whitespace-pre-line text-sm">
                {aiOzetGoster.ai_ozet}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-muted border border-border rounded-3xl p-8 text-muted-foreground font-medium text-center flex flex-col items-center gap-3">
            <FileText size={40} className="opacity-40" />
            Bu randevu için tahlil veya şikayet notu bulunmuyor.
          </div>
        )}
        
        <Button 
          onClick={() => setAiOzetGoster(null)} 
          className="w-full mt-6 rounded-2xl font-bold h-14 bg-background border-2 border-border text-foreground transition-all"
        >
          Kapat
        </Button>
      </div>
    </DialogContent>
  )}
</Dialog>

    </div>
  );
}