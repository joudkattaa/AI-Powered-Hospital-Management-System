"use client";

import { ChangeEvent, useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, User, Lock, Eye, EyeOff, Mail, Phone, Calendar, MapPin, ChevronDown } from "lucide-react"; 
import { useRouter } from 'next/navigation';
import { useLanguage } from "@/context/LanguageContext";

export default function HastaKayit() {
  const [formData, setFormData] = useState({
    name: "",
    tc: "",
    email: "",
    phone: "",
    birthDate: "",
    password: "",
    passwordConfirm: "",
    city: "",
  });
  
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
  const [sehir, setSehir] = useState("");
  const [cities, setCities] = useState<string[]>([]);
  const { t } = useLanguage();

  useEffect(() => {
    const fetchCities = async () => {
      try {
        const response = await fetch('/api/cities');
        const data = await response.json();
        setCities(data);
      } catch (error) {
        console.error("Şehirler yüklenirken hata oluştu:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCities();
  }, []);

  const isValidTC = (tc: string) => {
    if (tc.length !== 11) return false;
    if (tc[0] === '0') return false;
    return true; 
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.name === "tc" && !/^\d*$/.test(e.target.value)) return;
    
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); 
    setError("");
    setLoading(true);

    if (!formData.name) {
        setError(t('hataAdSoyad') || "Lütfen adınızı ve soyadınızı giriniz.");
        setLoading(false);
        return;
    }
    if (!isValidTC(formData.tc)) {
        setError(t('hataGecersizTc') || "Geçersiz T.C. Kimlik Numarası girdiniz.");
        setLoading(false);
        return;
    }
    if (!formData.email || !formData.phone || !formData.birthDate) {
        setError(t('hataEksikBilgi') || "Lütfen tüm iletişim ve doğum tarihi bilgilerini doldurunuz.");
        setLoading(false);
        return;
    }
    if (formData.password.length < 6) {
        setError(t('hataSifreUzunluk') || "Şifre en az 6 karakter olmalıdır.");
        setLoading(false);
        return;
    }
    if (formData.password !== formData.passwordConfirm) {
        setError(t('hataSifreUyumsuz') || "Şifreler birbiriyle uyuşmuyor.");
        setLoading(false);
        return;
    }
    if (!/^0\d{10}$/.test(formData.phone)) {
        setError(t('hataTelefonFormat') || "Telefon numarası '0' ile başlamalı ve 11 haneli olmalıdır (Örn: 05551234567).");
        setLoading(false);
        return;
    }
    if (!sehir) {
        setError(t('hataSehirSecimi') || "Lütfen yaşadığınız şehri seçiniz.");
        setLoading(false);
        return;
    }

    try {
        const response = await fetch('/api/auth/register', { 
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: formData.name,
                tc_no: formData.tc,
                email: formData.email,
                phone: formData.phone,
                birthDate: formData.birthDate,
                password: formData.password,
                city: sehir,
                role: 'PATIENT' 
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || t('hataKayitBasarisiz') || 'Kayıt başarısız.');
        }

        alert(t('kayitBasariliAlert') || "Kayıt Başarılı!");
        router.push('/auth/hasta-giris');

    } catch (err: unknown) {
        setError(err instanceof Error ? err.message : String(err));
    } finally {
        setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-[90vw] flex flex-col md:flex-row gap-x-8 overflow-hidden shadow-xl h-[calc(100vh-100px)] rounded-xl p-10">
      <div className="w-full md:w-130 relative h-64 md:h-full">
        <Image
          src="/images/login-image.png"
          alt="Login"
          fill
          className="object-cover"
        />
      </div>
      <div className="w-full md:w-1/2 flex flex-col h-full overflow-y-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-muted hover:scrollbar-thumb-muted-foreground/50 pr-2">
        <CardHeader className="mb-8 text-center p-0 shrink-0">
          <CardTitle className="text-2xl md:text-3xl text--[#5acad0] font-bold">
            {t('hastakayit') || "HASTA KAYIT"}
          </CardTitle>
          <CardDescription className="italic font-medium">
            {t('hastasistemAciklamasi') || "AHRS sistemine kayıt olun ve randevularınızı yönetin."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 p-0">
          
          <div className="space-y-1">
             <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">
               {t('kisiselBilgiler') || "Kişisel Bilgiler"}
             </p>
             <div className="relative group">
               <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#5acad0] transition-colors" size={20} />
               <Input name="name" placeholder={t('placeholderAdSoyad') || "Ad Soyad"} value={formData.name} onChange={handleChange} className="rounded-xl h-12 pl-10 focus-visible:ring-[#5acad0]" />
             </div>
          </div>
          
          <div className="space-y-1">
             <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">
               {t('kimlikdogrulama') || "Kimlik Doğrulama"}
             </p>
             <div className="relative group">
               <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#5acad0] transition-colors" size={20} />
               <Input name="tc" placeholder={t('placeholderTc') || "T.C. Kimlik No"} maxLength={11} value={formData.tc} onChange={handleChange} className="rounded-xl h-12 pl-10 focus-visible:ring-[#5acad0]" />
             </div>
          </div>

          <div className="space-y-1">
             <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">
               {t('ilitisim') || "İletişim & Doğum Tarihi"}
             </p>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                   <div className="relative group md:col-span-2">
                     <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#5acad0] transition-colors" size={18} />
                     <Input name="email" type="email" placeholder={t('placeholderEposta') || "E-posta Adresi"} value={formData.email} onChange={handleChange} className="rounded-xl h-12 pl-10 pr-10 focus-visible:ring-[#5acad0]" />
                   </div>
                   <div className="relative group">
                     <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#5acad0] transition-colors" size={18} />
                     <Input name="phone" placeholder={t('placeholderTelefon') || "Telefon Numarası -05"} maxLength={11} value={formData.phone} 
                     onChange={(e) => setFormData({...formData, phone: e.target.value.replace(/\D/g, "")})}
                     className="rounded-xl h-12 pl-10 pr-10 focus-visible:ring-[#5acad0]" />
                   </div>
                   <div className="relative group md:col-span-3 mt-1">
                     <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#5acad0] transition-colors" size={18} />
                     <Input name="birthDate" type="date" value={formData.birthDate} onChange={handleChange} className="h-12 rounded-xl pl-10 pr-4 focus-visible:ring-[#5acad0] text-muted-foreground" />
                   </div>
                 </div>
          </div>

          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">
              {t('yasasehir') || "Yaşadığınız Şehir"}
            </p>
            <div className="relative group">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors z-10" size={20} />
              <select
                required
                value={sehir}
                onChange={(e) => setSehir(e.target.value)}
                disabled={loading} 
                className="w-full rounded-xl h-12 border border-input bg-background pl-10 pr-10 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 appearance-none transition-colors cursor-pointer"
              >
                <option value="" disabled>
                  {loading ? (t('sehirlerYukleniyor') || "Şehirler Yükleniyor...") : (t('sehirSeciniz') || "Şehir Seçiniz")}
                </option>
                {cities.map((il, idx) => (
                  <option key={idx} value={il}>{t(il) || il}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
            </div>
          </div>

          <div className="space-y-1">
             <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">
               {t('guvenlik') || "Güvenlik"}
             </p>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative group">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#5acad0] transition-colors" size={20} />
                  <Input 
                    name="password" 
                    type={showPassword ? "text" : "password"} 
                    placeholder={t('placeholderSifre') || "Şifre"}
                    value={formData.password} 
                    onChange={handleChange} 
                    className="rounded-xl h-12 pl-10 pr-10 focus-visible:ring-[#5acad0]" 
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPassword(!showPassword)} 
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#5acad0] transition-colors"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <div className="relative group">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#5acad0] transition-colors" size={20} />
                  <Input 
                    name="passwordConfirm" 
                    type={showPasswordConfirm ? "text" : "password"} 
                    placeholder={t('placeholderSifreTekrar') || "Şifre Tekrar"}
                    value={formData.passwordConfirm} 
                    onChange={handleChange} 
                    className="rounded-xl h-12 pl-10 pr-10 focus-visible:ring-[#5acad0]" 
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPasswordConfirm(!showPasswordConfirm)} 
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#5acad0] transition-colors"
                  >
                    {showPasswordConfirm ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
             </div>
          </div>

          {error && (
            <p className="text-sm text-destructive font-bold bg-destructive/10 p-4 rounded-xl border border-destructive/20 italic animate-shake">
              {error}
            </p>
          )}
        </CardContent>

        <CardFooter className="flex flex-col gap-4 mt-auto p-0 shrink-0">
          <Button 
            className="w-full h-14 text-base bg-[#5acad0] hover:bg-[#48b0b6] shadow-lg shadow-[#5acad0]/20 transition-all rounded-2xl font-black italic mt-4" 
            onClick={handleSubmit} 
            disabled={loading}
          >
            {loading ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> {t('isleniyor') || "İşleniyor..."}</> : (t('hesapolustur') || "Hesap Oluştur")}
          </Button>
          <p className="text-sm text-center text-muted-foreground font-medium">
            {t('uye') || "Zaten üyeliğiniz var mı?"}{" "}
            <Link href="/auth/hasta-giris" replace className="text-[#5acad0] font-bold hover:underline">
              {t('girisYapLink') || "Giriş Yap"}
            </Link>
          </p>
        </CardFooter>
      </div>
    </Card>
  );
}