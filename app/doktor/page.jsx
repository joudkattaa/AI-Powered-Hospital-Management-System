"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { 
  CalendarDays, Users, Clock, LogOut, Search, MapPin, Stethoscope 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge"; 

const todayAppointments = [
  { id: 1, time: "09:00", patient: "Joud Kattaa", tc: "123", type: "Muayene", status: "Bekliyor" },
  { id: 2, time: "09:30", patient: "Nour Demir", tc: "456", type: "Kontrol", status: "İçeride" },
  { id: 3, time: "10:00", patient: "Ahmad Kaya", tc: "789", type: "Muayene", status: "Tamamlandı" },
  { id: 4, time: "10:30", patient: "Sara SH", tc: "321", type: "Sonuç", status: "Bekliyor" },
];

export default function DoctorDashboard() {
  const router = useRouter();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      if (userData.role !== 'DOCTOR') {
        router.push('/auth/giris');
        return;
      }
      setDoctor(userData);
    } else {
      router.push('/auth/giris');
    }
    setLoading(false);
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("user");
    router.push("/");
  };

  if (loading) return <div className="h-screen flex items-center justify-center">Yükleniyor...</div>;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 text-primary font-bold text-xl">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white">
              <Stethoscope size={18} />
            </div>
            MHRS Doktor Paneli
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden md:block">
              <div className="font-bold text-sm text-slate-800">{doctor?.name}</div>
              <div className="text-xs text-slate-500 truncate max-w-[200px]">{doctor?.hospital}</div>
            </div>
            <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-primary font-bold border border-slate-200">
              {doctor?.name?.charAt(0)}
            </div>
            <Button variant="ghost" size="icon" onClick={handleLogout} className="text-red-500 hover:bg-red-50 hover:text-red-600">
              <LogOut size={20} />
            </Button>
          </div>
        </div>
      </header>
      <main className="container mx-auto px-4 py-8 flex-1">
        <div className="mb-8 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
          <div className="relative z-10">
            <h1 className="text-2xl md:text-3xl font-bold mb-2">Hoş Geldiniz, {doctor?.name}</h1>
            <p className="opacity-90 flex items-center gap-2">
              <MapPin size={16} /> 
              {doctor?.hospital ? doctor.hospital : "Henüz hastane ataması yapılmadı"}
            </p>
          </div>
          <div className="absolute right-0 top-0 h-full w-1/3 bg-white/10 skew-x-12 transform origin-bottom-right"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="border-l-4 border-l-blue-500 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Bugünkü Randevular</CardTitle>
              <CalendarDays className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-800">12</div>
              <p className="text-xs text-slate-500 mt-1">4 boş saat dilimi kaldı</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Bakılan Hastalar</CardTitle>
              <Users className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-800">3</div>
              <p className="text-xs text-slate-500 mt-1">%25 Tamamlandı</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-orange-500 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Bekleyen Raporlar</CardTitle>
              <Clock className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-800">2</div>
              <p className="text-xs text-slate-500 mt-1">İmza bekleniyor</p>
            </CardContent>
          </Card>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-800">Bugünkü Randevu Listesi</h2>
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input 
                    type="text" 
                    placeholder="Hasta ara..." 
                    className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3">Saat</th>
                  <th className="px-6 py-3">Hasta Adı</th>
                  <th className="px-6 py-3">T.C. Kimlik</th>
                  <th className="px-6 py-3">İşlem Türü</th>
                  <th className="px-6 py-3">Durum</th>
                  <th className="px-6 py-3 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {todayAppointments.map((app) => (
                  <tr key={app.id} className="bg-white border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-700">{app.time}</td>
                    <td className="px-6 py-4 font-medium text-slate-900">{app.patient}</td>
                    <td className="px-6 py-4 text-slate-500 font-mono">{app.tc}</td>
                    <td className="px-6 py-4">
                        <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-md text-xs font-medium border border-blue-100">
                            {app.type}
                        </span>
                    </td>
                    <td className="px-6 py-4">
                        {app.status === "Bekliyor" && <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50">Bekliyor</Badge>}
                        {app.status === "İçeride" && <Badge variant="default" className="bg-green-600 hover:bg-green-700">İçeride</Badge>}
                        {app.status === "Tamamlandı" && <Badge variant="secondary" className="bg-slate-200 text-slate-600">Tamamlandı</Badge>}
                    </td>
                    <td className="px-6 py-4 text-right">
                        <Button size="sm" variant="outline" className="text-primary border-primary/20 hover:bg-primary/5">
                            Detay
                        </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </div>
  );
}