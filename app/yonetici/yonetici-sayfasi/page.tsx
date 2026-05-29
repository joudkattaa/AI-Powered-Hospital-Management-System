"use client";

import { useState, useEffect } from "react";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Building2, Search, X, Loader2, LogOut } from "lucide-react";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

interface Hospital {
  id: number;
  name: string;
  city: string;
}

export default function AdminDashboard() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]); // قائمة المشافي حسب المدينة
  const [doctors, setDoctors] = useState<any[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedHospitalId, setSelectedHospitalId] = useState(""); // سنعتمد هذا للحفظ
  const [saving, setSaving] = useState(false);

  // 1. جلب البيانات الأولية (الأطباء والمدن المتاحة)
  useEffect(() => {
    fetchInitialData();
  }, []);

  // 2. جلب المشافي ديناميكياً عند تغيير المدينة المختارة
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
      
      // استخراج المدن الفريدة من قائمة المشافي الكلية
      const uniqueCities = Array.from(new Set(hospData.map((h: any) => h.city))) as string[];
      setCities(uniqueCities.sort());

    } catch (error) {
      console.error("Hata:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignClick = (doctor: any) => {
    setSelectedDoctor(doctor);
    setSelectedCity(doctor.city || ""); 
    setSelectedHospitalId(""); // تصفير الاختيار عند فتح النافذة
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
        // تحديث القائمة محلياً لعرض اسم المشفى الجديد فوراً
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
    } catch (error) {
      alert("Sunucu hatası.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-slate-500 font-medium">Veriler yükleniyor...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 p-6 md:p-10">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Yönetici Paneli</h1>
        <div className="flex items-center gap-3">
          {/* <Link href="/yonetici/hastane-ekle">
            <Button variant="outline" className="text-primary border-primary/20">
              <Building2 className="w-4 h-4 mr-2" /> Hastane Yönetimi
            </Button>
          </Link> */}
          <Link href="/">
            <Button variant="outline" className="text-red-600 border-red-200">
              <LogOut className="w-4 h-4 mr-2" /> Çıkış
            </Button>
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Doktor veya Branş Ara..." 
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <Table>
          <TableHeader className="bg-slate-50/80">
            <TableRow>
              <TableHead>Ad Soyad</TableHead>
              <TableHead>Branş</TableHead>
              <TableHead>Görev Yeri</TableHead>
              <TableHead>Durum</TableHead>
              <TableHead className="text-right">İşlemler</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {doctors
              .filter(d => d.name.toLowerCase().includes(searchTerm.toLowerCase()) || d.brans?.toLowerCase().includes(searchTerm.toLowerCase()))
              .map((doctor) => (
                <TableRow key={doctor.id}>
                  <TableCell className="font-semibold text-slate-700">{doctor.name}</TableCell>
                  <TableCell>{doctor.brans}</TableCell>
                  <TableCell>
                    <span className={doctor.hospital ? "text-slate-900" : "text-amber-600 font-medium"}>
                      {doctor.hospital || "⚠️ Atama Bekliyor"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${doctor.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                      {doctor.status || 'PENDING'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" onClick={() => handleAssignClick(doctor)}>Atama Yap</Button>
                  </TableCell>
                </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <AnimatePresence>
        {selectedDoctor && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden"
            >
              <div className="bg-slate-50 px-6 py-4 border-b flex justify-between items-center">
                <h3 className="text-lg font-bold text-slate-800">Hastane Ataması: {selectedDoctor.name}</h3>
                <button onClick={() => setSelectedDoctor(null)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
              </div>
              
              <div className="p-6 space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Şehir</label>
                    <select 
                      className="w-full h-11 rounded-lg border border-slate-200 bg-white px-3 focus:ring-2 focus:ring-primary"
                      value={selectedCity}
                      onChange={(e) => {
                        setSelectedCity(e.target.value);
                        setSelectedHospitalId(""); 
                      }}
                    >
                      <option value="">Şehir Seçiniz</option>
                      {cities.map(city => <option key={city} value={city}>{city}</option>)}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Hastane</label>
                    <select 
                      disabled={!selectedCity}
                      value={selectedHospitalId}
                      onChange={(e) => setSelectedHospitalId(e.target.value)}
                      className="w-full h-11 rounded-lg border border-slate-200 bg-white px-3 focus:ring-2 focus:ring-primary disabled:opacity-50"
                    >
                      <option value="">Hastane Seçiniz...</option>
                      {hospitals.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t flex gap-3 justify-end">
                <Button variant="outline" onClick={() => setSelectedDoctor(null)}>İptal</Button>
                <Button 
                  className="bg-primary text-white hover:bg-primary/90" 
                  onClick={handleSaveAssignment} 
                  disabled={!selectedHospitalId || saving}
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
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