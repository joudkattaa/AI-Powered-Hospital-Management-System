"use client";

import { useState, useEffect } from "react";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Building2, Stethoscope, Search, Save, X, Loader2, LogOut } from "lucide-react";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

const hospitalsByCity: Record<string, string[]> = {
  "İstanbul": ["Başakşehir Çam ve Sakura", "Cerrahpaşa Tıp", "Çapa Tıp Fakültesi", "Şişli Hamidiye Etfal"],
  "Ankara": ["Ankara Şehir Hastanesi", "Hacettepe Üniversitesi", "Gazi Üniversitesi"],
  "İzmir": ["Ege Üniversitesi", "İzmir Atatürk Eğitim Araştırma"],
  "Bursa": ["Bursa Şehir Hastanesi", "Uludağ Üniversitesi"],
  "Antalya": ["Antalya Eğitim Araştırma", "Akdeniz Üniversitesi"],
  "Adana": ["Adana Şehir Hastanesi", "Çukurova Üniversitesi"],
  "Gaziantep": ["Gaziantep Şehir Hastanesi"],
  "Konya": ["Konya Şehir Hastanesi", "Selçuk Üniversitesi"]
};

export default function AdminDashboard() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedHospital, setSelectedHospital] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async () => {
    try {
      const res = await fetch('/api/admin/doctors'); 
      const data = await res.json();
      setDoctors(data);
    } catch (error) {
      console.error("Hata:", error);
      alert("Veri çekilirken hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  const handleAssignClick = (doctor: any) => {
    setSelectedDoctor(doctor);
    setSelectedCity(doctor.city || ""); 
    setSelectedHospital(doctor.hospital || ""); 
  };
  const handleSaveAssignment = async () => {
    if (!selectedDoctor || !selectedHospital) return;
    setSaving(true);

    try {
        const response = await fetch('/api/admin/doctors', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                doctorId: selectedDoctor.id,
                hospital: selectedHospital,
                city: selectedCity
            })
        });

        if (response.ok) {
            const updatedDoctors = doctors.map((doc) => 
                doc.id === selectedDoctor.id 
                  ? { ...doc, hospital: selectedHospital, city: selectedCity, status: "ACTIVE" } 
                  : doc
            );
            setDoctors(updatedDoctors);
            setSelectedDoctor(null);
            alert(`✅ ${selectedDoctor.name} başarıyla ${selectedHospital}'ne atandı.`);
        } else {
            alert("❌ Hata oluştu. Lütfen tekrar deneyin.");
        }
    } catch (error) {
        console.error(error);
        alert("Sunucu hatası.");
    } finally {
        setSaving(false);
    }
  };

  if (loading) {
      return (
          <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
              <Loader2 className="w-10 h-10 animate-spin text-primary" />
              <p className="text-slate-500 font-medium">Doktor listesi yükleniyor...</p>
          </div>
      );
  }
  return (
    <div className="min-h-screen bg-slate-50/50 p-6 md:p-10">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Doktor Yönetimi</h1>
          <p className="text-slate-500 mt-1">
             Sistemdeki kayıtlı doktorları görüntüleyin ve hastane atamalarını yapın.
          </p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
             <Link href="/">
                <Button variant="outline" className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200">
                    <LogOut className="w-4 h-4 mr-2" /> Çıkış
                </Button>
            </Link>
        </div>
      </div>
      <div className="max-w-7xl mx-auto bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-white/50 flex items-center gap-3">
             <div className="relative w-full md:w-96">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input 
                  placeholder="İsim, branş veya şehir ara..." 
                  className="pl-10 bg-slate-50 border-slate-200 focus:bg-white transition-all"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <div className="text-sm text-slate-400 ml-auto hidden md:block">
                Toplam: <span className="font-bold text-slate-700">{doctors.length}</span> Doktor
            </div>
        </div>

        {/* الجدول */}
        <div className="overflow-x-auto">
            <Table>
            <TableHeader className="bg-slate-50/80">
                <TableRow>
                <TableHead className="w-[80px]">ID</TableHead>
                <TableHead>Ad Soyad</TableHead>
                <TableHead>Branş</TableHead>
                <TableHead>Görev Yeri</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead className="text-right pr-6">İşlemler</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {doctors.filter(d => 
                    d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    d.brans?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    d.city?.toLowerCase().includes(searchTerm.toLowerCase())
                ).map((doctor) => (
                <TableRow key={doctor.id} className="hover:bg-slate-50/50 transition-colors">
                    <TableCell className="font-mono text-xs text-slate-400">
                        {doctor.id.toString().slice(0, 6)}...
                    </TableCell>
                    <TableCell>
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm uppercase shadow-sm">
                                {doctor.name.charAt(0)}
                            </div>
                            <div>
                                <div className="font-semibold text-slate-700">{doctor.name}</div>
                                <div className="text-xs text-slate-400">{doctor.email}</div>
                            </div>
                        </div>
                    </TableCell>
                    <TableCell>
                        <div className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600">
                            <Stethoscope className="w-3 h-3 mr-1.5" />
                            {doctor.brans}
                        </div>
                    </TableCell>
                    <TableCell>
                        {doctor.hospital ? (
                            <div className="flex flex-col">
                                <span className="font-medium text-sm text-slate-700 flex items-center gap-1.5">
                                    <Building2 size={14} className="text-slate-400" /> 
                                    {doctor.hospital}
                                </span>
                                <span className="text-xs text-slate-400 ml-5">{doctor.city}</span>
                            </div>
                        ) : (
                            <span className="text-slate-400 text-sm italic flex items-center gap-1">
                                <Building2 size={14} /> Atama Bekliyor ({doctor.city})
                            </span>
                        )}
                    </TableCell>
                    <TableCell>
                    {doctor.status === "ACTIVE" || doctor.status === "Aktif" ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        Aktif
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-100">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        Onay Bekliyor
                        </span>
                    )}
                    </TableCell>
                    <TableCell className="text-right pr-6">
                    <Button 
                        size="sm" 
                        variant={doctor.hospital ? "outline" : "default"}
                        className={doctor.hospital 
                            ? "border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-primary" 
                            : "bg-primary hover:bg-primary/90 text-white shadow-md shadow-primary/20"}
                        onClick={() => handleAssignClick(doctor)}
                    >
                        {doctor.hospital ? "Değiştir" : "Hastane Ata"}
                    </Button>
                    </TableCell>
                </TableRow>
                ))}
                
                {doctors.length === 0 && !loading && (
                    <TableRow>
                        <TableCell colSpan={6} className="h-32 text-center text-slate-500">
                            Kayıtlı doktor bulunamadı.
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
            </Table>
        </div>
      </div>
      <AnimatePresence>
      {selectedDoctor && (
        <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <motion.div 
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden"
          >
        
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                <h3 className="text-lg font-bold text-slate-800">Hastane Ataması</h3>
                <button onClick={() => setSelectedDoctor(null)} className="text-slate-400 hover:text-red-500 transition-colors p-1 rounded-full hover:bg-red-50">
                    <X size={20} />
                </button>
            </div>
            <div className="p-6 space-y-6">
                
                {/* معلومات الدكتور */}
                <div className="flex items-center gap-4 p-4 bg-primary/5 rounded-xl border border-primary/10">
                    <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-primary font-bold text-lg shadow-sm border border-slate-100">
                        {selectedDoctor.name.charAt(0)}
                    </div>
                    <div>
                        <p className="font-bold text-slate-800 text-lg leading-none mb-1">{selectedDoctor.name}</p>
                        <p className="text-sm text-slate-500 flex items-center gap-1">
                            <Stethoscope size={12} /> {selectedDoctor.brans}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">Şehir</label>
                        <select 
                            className="w-full h-11 rounded-lg border border-slate-200 bg-white px-3 text-slate-700 focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none transition-all cursor-pointer hover:border-primary/50"
                            value={selectedCity}
                            onChange={(e) => {
                                setSelectedCity(e.target.value);
                                setSelectedHospital(""); 
                            }}
                        >
                            <option value="" disabled>Şehir Seçiniz</option>
                            {Object.keys(hospitalsByCity).map(city => (
                                <option key={city} value={city}>{city}</option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">Hastane</label>
                        <select 
                            className="w-full h-11 rounded-lg border border-slate-200 bg-white px-3 text-slate-700 disabled:bg-slate-50 disabled:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none transition-all cursor-pointer hover:border-primary/50"
                            value={selectedHospital}
                            onChange={(e) => setSelectedHospital(e.target.value)}
                            disabled={!selectedCity}
                        >
                            <option value="" disabled>
                                {selectedCity ? "Hastane Seçiniz" : "Önce Şehir Seçiniz"}
                            </option>
                            {selectedCity && hospitalsByCity[selectedCity]?.map(hospital => (
                                <option key={hospital} value={hospital}>{hospital}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex gap-3 justify-end">
                <Button 
                    variant="outline" 
                    onClick={() => setSelectedDoctor(null)}
                    disabled={saving}
                    className="border-slate-200 hover:bg-white hover:text-slate-800"
                >
                    İptal
                </Button>
                <Button 
                    className="bg-primary hover:bg-primary/90 text-white min-w-[140px]" 
                    onClick={handleSaveAssignment}
                    disabled={!selectedHospital || saving}
                >
                    {saving ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <Save className="w-4 h-4 mr-2" />}
                    {saving ? "Kaydediliyor..." : "Kaydet ve Ata"}
                </Button>
            </div>

          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

    </div>
  );
}