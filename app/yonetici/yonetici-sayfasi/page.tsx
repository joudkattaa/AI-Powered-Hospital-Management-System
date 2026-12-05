"use client";
import type { Doctor } from '@/lib/client-types';
import { logoutSession } from "@/lib/logout";

import { useState, useEffect } from "react";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Search, X, Loader2, LogOut, ShieldCheck, MapPin, Building2, UserCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

interface Hospital {
  id: number;
  name: string;
  city: string;
}

export default function AdminDashboard() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]); 
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedHospitalId, setSelectedHospitalId] = useState(""); 
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedCity) {
      fetch(`/api/admin/hospitals?city=${selectedCity}`)
        .then((res) => res.json())
        .then((data) => setHospitals(data));
    } else {
      setHospitals([]);
    }
  }, [selectedCity]);

  const fetchInitialData = async () => {
    try {
      const [docsRes, hospRes] = await Promise.all([
        fetch('/api/admin/doctors'),
        fetch('/api/admin/hospitals') 
      ]);

      const docsData = await docsRes.json();
      const hospData = await hospRes.json();

      setDoctors(docsData);
      
      const uniqueCities = Array.from(new Set(hospData.map((h: Hospital) => h.city))) as string[];
      setCities(uniqueCities.sort());

    } catch (error) {
      console.error("Hata:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignClick = (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setSelectedCity(doctor.city || ""); 
    setSelectedHospitalId(""); 
  };

  const handleSaveAssignment = async () => {
    if (!selectedDoctor || !selectedHospitalId) {
      alert("Lütfen bir hastane seçiniz!");
      return;
    }
    setSaving(true);

    try {
      const response = await fetch('/api/admin/doctors', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doctorId: selectedDoctor.id,
          hospitalId: selectedHospitalId,
          city: selectedCity
        })
      });

      if (response.ok) {
        const hospitalName = hospitals.find(h => h.id.toString() === selectedHospitalId)?.name;
        
        setDoctors(prev => prev.map((doc) => 
          doc.id === selectedDoctor.id 
            ? { ...doc, hospital: hospitalName, city: selectedCity, status: "ACTIVE" } 
            : doc
        ));
        
        setSelectedDoctor(null);
        alert(`✅ ${selectedDoctor.name} başarıyla atandı.`);
      } else {
        alert("❌ Atama sırasında bir hata oluştu.");
      }
    } catch {
      alert("Sunucu hatası.");
    } finally {
      setSaving(false);
    }
  };

  // --- شاشة التحميل الفخمة ---
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50/50 space-y-4 animate-in fade-in duration-700">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center shadow-inner">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
        <p className="text-slate-600 font-bold tracking-widest uppercase text-sm">Veriler Yükleniyor...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10 font-sans">
      
      {/* 🌟 الترويسة (Header) 🌟 */}
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-sm">
            <ShieldCheck size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight">Yönetici Paneli</h1>
            <p className="text-slate-500 font-medium text-sm mt-1">Sistemdeki doktorları ve hastaneleri yönetin.</p>
          </div>
        </div>

        <Link href="/" onClick={async event => { event.preventDefault(); await logoutSession(); window.location.assign("/"); }}>
          <Button variant="outline" className="rounded-xl border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 font-bold transition-all h-11 px-6 shadow-sm">
            <LogOut className="w-4 h-4 mr-2" /> Çıkış Yap
          </Button>
        </Link>
      </div>

      {/* 🌟 الحاوية الرئيسية (البحث والجدول) 🌟 */}
      <div className="max-w-7xl mx-auto bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100 overflow-hidden">
        
        {/* شريط البحث */}
        <div className="p-6 md:p-8 border-b border-slate-100 bg-slate-50/30">
          <div className="relative w-full md:w-[400px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <Input 
              placeholder="Doktor adı veya branş ara..." 
              className="pl-12 h-14 rounded-2xl bg-white border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 shadow-sm text-base font-medium transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* الجدول */}
        <div className="overflow-x-auto">
          <Table className="w-full">
            <TableHeader className="bg-slate-50">
              <TableRow className="border-b border-slate-100 hover:bg-transparent">
                <TableHead className="py-5 px-6 text-[11px] font-black tracking-widest uppercase text-slate-400">Ad Soyad</TableHead>
                <TableHead className="py-5 px-6 text-[11px] font-black tracking-widest uppercase text-slate-400">Branş</TableHead>
                <TableHead className="py-5 px-6 text-[11px] font-black tracking-widest uppercase text-slate-400">Görev Yeri</TableHead>
                <TableHead className="py-5 px-6 text-[11px] font-black tracking-widest uppercase text-slate-400">Durum</TableHead>
                <TableHead className="py-5 px-6 text-[11px] font-black tracking-widest uppercase text-slate-400 text-right">İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doctors
                .filter(d => d.name.toLowerCase().includes(searchTerm.toLowerCase()) || d.brans?.toLowerCase().includes(searchTerm.toLowerCase()))
                .map((doctor) => (
                  <TableRow key={doctor.id} className="group hover:bg-primary/5 border-b border-slate-50 transition-colors">
                    
                    <TableCell className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                          <UserCircle size={20} />
                        </div>
                        <span className="font-bold text-slate-800 text-base">{doctor.name}</span>
                      </div>
                    </TableCell>
                    
                    <TableCell className="py-4 px-6 font-medium text-slate-600">{doctor.brans}</TableCell>
                    
                    <TableCell className="py-4 px-6">
                      {doctor.hospital ? (
                        <div className="flex items-center gap-2 text-slate-700 font-semibold">
                          <Building2 size={16} className="text-emerald-500" /> {doctor.hospital}
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-600 px-3 py-1.5 rounded-lg text-xs font-bold border border-amber-200/50">
                          <MapPin size={14} /> Atama Bekliyor
                        </div>
                      )}
                    </TableCell>
                    
                    <TableCell className="py-4 px-6">
                      <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        doctor.status === 'ACTIVE' 
                          ? 'bg-emerald-500/10 text-emerald-600' 
                          : 'bg-slate-100 text-slate-500'
                      }`}>
                        {doctor.status === 'ACTIVE' ? 'Aktİf' : doctor.status || 'Beklİyor'}
                      </span>
                    </TableCell>
                    
                    <TableCell className="py-4 px-6 text-right">
                      <Button 
                        size="sm" 
                        onClick={() => handleAssignClick(doctor)}
                        className="rounded-xl font-bold bg-primary text-white hover:bg-primary/90 shadow-sm shadow-primary/20 h-9 px-4"
                      >
                        Atama Yap
                      </Button>
                    </TableCell>
                    
                  </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* 🌟 النافذة المنبثقة (Modal) الفخمة 🌟 */}
      <AnimatePresence>
        {selectedDoctor && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} 
              animate={{ scale: 1, y: 0 }} 
              exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-[2.5rem] w-full max-w-md shadow-2xl overflow-hidden border border-white/20"
            >
              {/* Header Modal */}
              <div className="bg-gradient-to-r from-slate-50 to-white px-8 py-6 border-b border-slate-100 flex justify-between items-center">
                <div>
                  <h3 className="text-xl font-black text-slate-800 tracking-tight">Hastane Ataması</h3>
                  <p className="text-sm font-semibold text-primary mt-1">{selectedDoctor.name}</p>
                </div>
                <button 
                  onClick={() => setSelectedDoctor(null)} 
                  className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
              
              {/* Body Modal */}
              <div className="p-8 space-y-6">
                
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase text-slate-500 tracking-widest ml-1">Görev Yapacağı Şehir</label>
                  <select 
                    className="w-full h-14 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-slate-700 font-semibold focus:bg-white focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all outline-none appearance-none"
                    value={selectedCity}
                    onChange={(e) => {
                      setSelectedCity(e.target.value);
                      setSelectedHospitalId(""); 
                    }}
                  >
                    <option value="">-- Şehir Seçiniz --</option>
                    {cities.map(city => <option key={city} value={city}>{city}</option>)}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase text-slate-500 tracking-widest ml-1">Atanacağı Hastane</label>
                  <select 
                    disabled={!selectedCity}
                    value={selectedHospitalId}
                    onChange={(e) => setSelectedHospitalId(e.target.value)}
                    className="w-full h-14 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-slate-700 font-semibold focus:bg-white focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all outline-none appearance-none disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">-- Hastane Seçiniz --</option>
                    {hospitals.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              {/* Footer Modal */}
              <div className="px-8 py-6 bg-slate-50/50 border-t border-slate-100 flex gap-3 justify-end">
                <Button 
                  variant="outline" 
                  onClick={() => setSelectedDoctor(null)}
                  className="rounded-xl font-bold h-12 px-6 border-slate-200 text-slate-600 hover:bg-slate-100"
                >
                  İptal
                </Button>
                <Button 
                  className="rounded-xl font-bold h-12 px-8 bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all" 
                  onClick={handleSaveAssignment} 
                  disabled={!selectedHospitalId || saving}
                >
                  {saving ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                  {saving ? "Kaydediliyor..." : "Atamayı Tamamla"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div> 
  );
}