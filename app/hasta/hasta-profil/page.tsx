"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  User, Mail,Home, Phone, Calendar, Hash, Droplet, 
  ShieldCheck, Edit3, Save, X, Loader2,
  MapPin,
  ArrowLeft
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

export default function ProfilSayfasi() {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    tc: "",
    email: "",
    phone: "", 
    birthDate: "",
    bloodType: "---",
    city:"",
  });

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      let formattedDate = "";
      const rawDate = userData.birth_date || userData.birthDate;
      if (rawDate) {
        formattedDate = rawDate.substring(0, 10); 
      }
      setFormData(prev => ({
        ...prev,
        name: userData.name || "",
        tc: userData.tc_no || userData.tc || "", 
        email: userData.email || "",
        phone: userData.phone || "", 
        birthDate: formattedDate, 
        city: userData.city || "",  
      }));
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    setLoading(true);
    setSuccess("");
    
    setTimeout(() => {
      const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
      storedUser.name = formData.name;
      localStorage.setItem("user", JSON.stringify(storedUser));
      setLoading(false);
      setIsEditing(false);
      setSuccess("Bilgileriniz başarıyla güncellendi!");
      setTimeout(() => setSuccess(""), 3000);
    }, 1000);
  };

  return (
    <div className="p-6 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 max-w-5xl mx-auto pb-32">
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
            <User size={20} />
          </div>
          <h1 className="text-2xl md:text-2xl font-black text-primary tracking-tight">Profilim</h1>
        </div>
        <p className="text-muted-foreground font-medium text-xs md:text-sm max-w-[250px] md:max-w-none">
          Kişisel Bilgilerinizi Görüntüleyin
        </p>
      </div>
      

      <Card className="relative overflow-hidden bg-card p-6 md:p-8 rounded-[2.5rem] border border-border shadow-lg flex flex-col md:flex-row items-center gap-8 group">
         <div className="absolute -top-20 -right-20 w-64 h-64 bg-primary opacity-10 rounded-full blur-3xl group-hover:opacity-20 transition-opacity duration-700 pointer-events-none"></div>
         
         <div className="w-18 h-18 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-black text-3xl shadow-xl shadow-primary/30 shrink-0 relative">
            {formData.name.charAt(0).toUpperCase()}
            <div className="absolute bottom-0 right-0 bg-emerald-500 w-6 h-6 rounded-full border-4 border-card flex items-center justify-center"></div>
         </div>
         <div className="text-center md:text-left flex-1 relative z-10">
            <div className="flex flex-col md:flex-row items-center gap-3 mb-2">
               <h2 className="text-2xl font-black text-foreground">{formData.name}</h2>
               <Badge className=" bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-none px-3 py-1 font-bold flex items-center gap-1">
                 <ShieldCheck size={10} /> Doğrulanmış Hesap
               </Badge>
            </div>
            <p className="text-muted-foreground font-medium text-sm mb-4">Hasta Numarası: <span className="text-foreground font-bold">#HST-{formData.tc.substring(0, 3)}</span></p>
            
            {!isEditing ? (
              <Button onClick={() => setIsEditing(true)} variant="outline" className="rounded-x2 border-border hover:bg-muted font-bold h-7 px-6 gap-2">
                <Edit3 size={10} /> Bilgileri Düzenle
              </Button>
            ) : (
              <div className="flex gap-3 justify-center md:justify-start">
                <Button onClick={handleSave} disabled={loading} className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 font-bold h-10 px-6 gap-2">
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} 
                  Kaydet
                </Button>
                <Button onClick={() => setIsEditing(false)} variant="ghost" className="rounded-xl text-destructive hover:bg-destructive/10 font-bold h-10 px-4">
                  İptal
                </Button>
              </div>
            )}
         </div>
      </Card>

      {success && (
        <div className="p-4 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-sm rounded-2xl border border-emerald-500/20 font-bold italic animate-in zoom-in-95 duration-300">
          ✅ {success}
        </div>
      )}

      <Card className="p-8 md:p-10 rounded-[2.5rem] border-border bg-card shadow-sm">
        <h3 className="text-xl font-black text-foreground mb-6 flex items-center gap-2">
          <User size={20} className="text-primary"/> Kişisel Bilgiler
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest ml-1">T.C. Kimlik No</label>
            <div className="relative">
              <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input 
                name="tc"
                value={formData.tc} 
                disabled={true} 
                className="h-14 rounded-2xl pl-12 bg-muted/50 border-border text-foreground font-bold opacity-70 cursor-not-allowed"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest ml-1">Ad Soyad</label>
            <div className="relative group">
              <User className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${isEditing ? 'text-primary' : 'text-muted-foreground'}`} size={18} />
              <Input 
                name="name"
                value={formData.name} 
                onChange={handleChange}
                disabled={!isEditing} 
                className={`h-14 rounded-2xl pl-12 font-bold ${isEditing ? 'bg-background border-primary ring-2 ring-primary/20' : 'bg-muted/30 border-border text-foreground'}`}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest ml-1">E-posta Adresi</label>
            <div className="relative group">
              <Mail className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${isEditing ? 'text-primary' : 'text-muted-foreground'}`} size={18} />
              <Input 
                name="email"
                type="email"
                value={formData.email} 
                onChange={handleChange}
                disabled={!isEditing} 
                className={`h-14 rounded-2xl pl-12 font-bold ${isEditing ? 'bg-background border-primary ring-2 ring-primary/20' : 'bg-muted/30 border-border text-foreground'}`}
              />
            </div>
          </div>

          {/* Telefon */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest ml-1">Cep Telefonu</label>
            <div className="relative group">
              <Phone className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${isEditing ? 'text-primary' : 'text-muted-foreground'}`} size={18} />
              <Input 
                name="phone"
                value={formData.phone} 
                onChange={handleChange}
                disabled={!isEditing} 
                className={`h-14 rounded-2xl pl-12 font-bold ${isEditing ? 'bg-background border-primary ring-2 ring-primary/20' : 'bg-muted/30 border-border text-foreground'}`}
              />
            </div>
          </div>

          {/* Doğum Tarihi */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest ml-1">Doğum Tarihi</label>
            <div className="relative group">
              <Calendar className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${isEditing ? 'text-primary' : 'text-muted-foreground'}`} size={18} />
              <Input 
                name="birthDate"
                type="date"
                value={formData.birthDate} 
                onChange={handleChange}
                disabled={!isEditing} 
                className={`h-14 rounded-2xl pl-12 font-bold ${isEditing ? 'bg-background border-primary ring-2 ring-primary/20' : 'bg-muted/30 border-border text-foreground'}`}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest ml-1">Doğum Tarihi</label>
            <div className="relative group">
            <MapPin className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${isEditing ? 'text-primary' : 'text-muted-foreground'}`} size={18} />
            {isEditing ? (
            <select
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  className={`h-14 w-full rounded-2xl pl-12 font-bold ${isEditing ? 'bg-background border border-primary ring-2 ring-primary/20' : 'bg-muted/30 border-border text-foreground'}`}
                >
                  <option value="" disabled>Şehir Seçiniz</option>
                  {["İstanbul", "Ankara", "İzmir", "Bursa", "Antalya", "Gaziantep"].map((il) => (
                    <option key={il} value={il} className="text-foreground">{il}</option>
                  ))}
                </select>
                ) : (
                <Input 
                  name="city"
                  value={formData.city} 
                  disabled={true} 
                  className="h-14 rounded-2xl pl-12 bg-muted/30 border-border font-bold opacity-100 text-foreground"
                />
              )}
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest ml-1">Kan Grubu</label>
            <div className="relative group">
              <Droplet className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${isEditing ? 'text-red-500' : 'text-red-500/70'}`} size={18} />
              {isEditing ? (
                <select 
                  name="bloodType"
                  value={formData.bloodType} 
                  onChange={handleChange}
                  className="h-14 w-full rounded-2xl pl-12 pr-4 font-bold bg-background border border-primary ring-2 ring-primary/20 outline-none appearance-none text-red-500 cursor-pointer transition-all"
                >
                  <option value="A RH+">---</option>
                  <option value="A RH+">A RH+</option>
                  <option value="A RH-">A RH-</option>
                  <option value="B RH+">B RH+</option>
                  <option value="B RH-">B RH-</option>
                  <option value="AB RH+">AB RH+</option>
                  <option value="AB RH-">AB RH-</option>
                  <option value="0 RH+">0 RH+</option>
                  <option value="0 RH-">0 RH-</option>
                </select>
              ) : (
                <Input 
                  name="bloodType"
                  value={formData.bloodType} 
                  disabled={true} 
                  className="h-14 rounded-2xl pl-12 bg-muted/30 border-border font-bold opacity-100 text-red-500"
                />
              )}
              
            </div>
          </div>

        </div>
      </Card>

    </div>
  );
}