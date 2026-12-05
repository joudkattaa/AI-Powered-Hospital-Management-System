"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Building2, MapPin, Plus, Loader2 } from "lucide-react";

export default function HastaneEkle() {
  const [formData, setFormData] = useState({ name: "", city: "", address: "" });
  const [dbCities, setDbCities] = useState<string[]>([]); // المدن من القاعدة
  const [loadingCities, setLoadingCities] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // جلب المدن من الـ API عند فتح الصفحة
    fetch("/api/cities")
      .then(res => res.json())
      .then(data => {
        setDbCities(data);
        setLoadingCities(false);
      })
      .catch(() => setLoadingCities(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!formData.name || !formData.city) return alert("Lütfen isim ve şehir seçiniz.");
  
  setSaving(true);
  try {
    const res = await fetch('/api/admin/hospitals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...formData,
        // ضمان إرسال الاسم والمدينة بحروف كبيرة تركية صحيحة
        name: formData.name.trim().toLocaleUpperCase('tr-TR'),
        city: formData.city.toLocaleUpperCase('tr-TR')
      })
    });

    if (res.ok) {
      setFormData({ name: "", city: "", address: "" });
      alert("Hastane başarıyla eklendi ✅");
    } else {
      const data = await res.json();
      alert(data.message || 'Hastane kaydedilemedi.');
    }
  } catch {
    alert("Hata oluştu ❌");
  } finally {
    setSaving(false);
  }
};
  return (
    <div className="p-8 max-w-2xl mx-auto">
      <Card className="shadow-xl">
        <CardHeader className="bg-primary/5">
          <CardTitle className="text-primary flex items-center gap-2">
            <Building2 /> Yeni Hastane Kaydı
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* اسم المشفى */}
            {/* قائمة المدن الديناميكية */}
            <div className="space-y-2">
              <label className="text-sm font-bold">Şehir</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <select 
                  className="w-full h-10 pl-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                  value={formData.city}
                  onChange={(e) => setFormData({...formData, city: e.target.value})}
                  disabled={loadingCities}
                >
                  <option value="">{loadingCities ? "Şehirler Yükleniyor..." : "Şehir Seçiniz"}</option>
                  {dbCities.map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-2">
  <label className="text-sm font-bold">Hastane Adı</label>
  <Input 
    placeholder="Örn: ŞİŞLİ HAMİDİYE ETFAL" 
    className="uppercase" // تجعل النص يظهر كبيراً في الواجهة
    value={formData.name}
    onChange={(e) => setFormData({
      ...formData, 
      name: e.target.value.toLocaleUpperCase('tr-TR') // تحول النص لكبير فوراً برمجياً
    })}
  />
</div>
            <Button type="submit" className="w-full font-bold h-12" disabled={saving}>
              {saving ? <Loader2 className="animate-spin mr-2" /> : <Plus className="mr-2" />}
              Hastaneyi Sisteme Ekle
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
