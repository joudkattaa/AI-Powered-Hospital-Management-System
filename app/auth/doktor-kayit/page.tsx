"use client";
import { ChangeEvent, useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, ChevronDown, User, Lock, Eye, EyeOff, Mail, Stethoscope, MapPin } from "lucide-react"; 
import { useRouter } from 'next/navigation';
import { useLanguage } from "@/context/LanguageContext";

export default function DoktorKayit() {
  const [formData, setFormData] = useState({
    name: "",
    tc: "",
    email: "",
    brans: "",
    city: "", 
    password: "",
    passwordConfirm: "",
  });
  
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
  const [cities, setCities] = useState<string[]>([]);
  const [loadingCities, setLoadingCities] = useState(true);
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
        setLoadingCities(false);
      }
    };

    fetchCities();
  }, []);

  const branslar = [
    "Acil Tıp",
    "Dahiliye - İç Hastalıkları",
    "Genel Cerrahi",
    "Kardiyoloji",
    "Ortopedi ve Travmatoloji",
    "Göz Hastalıkları",
    "Çocuk Sağlığı ve Hastalıkları",
    "Dermatoloji (Cildiye)",
    "Diş Hekimliği",
    "Kulak Burun Boğaz Hastalıkları - KBB",
    "Nöroloji (Sinir Hastalıkları)",
    "Kadın Hastalıkları ve Doğum",
    "Üroloji",
    "Göğüs Hastalıkları",
    "Psikiyatri",
    "Enfeksiyon Hastalıkları",
    "Fiziksel Tıp ve Rehabilitasyon",
    "Beyin ve Sinir Cerrahisi",
    "Gastroenteroloji",
    "Endokrinoloji ve Metabolizma Hastalıkları"
  ];

  const isValidTC = (tc: string) => {
    if (tc.length !== 11) return false;
    if (tc[0] === '0') return false;
    return true; 
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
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

    if (!isValidTC(formData.tc)) {
        setError(t('hataGecersizTc') || "Geçersiz T.C. Kimlik Numarası girdiniz.");
        setLoading(false);
        return;
    }
    if (!formData.brans) {
        setError(t('hataBransSeciniz') || "Lütfen bir uzmanlık alanı seçiniz.");
        setLoading(false);
        return;
    }
    if (!formData.city) { 
        setError(t('hataSehirSeciniz') || "Lütfen görev yapmak istediğiniz şehri seçiniz.");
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

    try {
        const response = await fetch('/api/kayit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: formData.name,
                tc_no: formData.tc,
                email: formData.email,
                password: formData.password,
                brans: formData.brans, 
                city: formData.city,  
                role: 'DOCTOR'        
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || t('hataKayitBasarisiz') || 'Kayıt işlemi başarısız.');
        }
        alert(t('kayitBasariliAlert') || "Kayıt Başarılı! \nHesabınız oluşturuldu. Yöneticinin hastane ataması yapması bekleniyor.");
        router.push('/auth/giris');

    } catch (err: unknown) {
        setError(err instanceof Error ? err.message : String(err));
    } finally {
        setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-[90vw] flex flex-col md:flex-row gap-x-8 overflow-hidden shadow-xl h-[calc(100vh-100px)] rounded-xl p-10 ">
      <div className="w-full md:w-130 relative h-64 md:h-full">
        <Image
          src="/images/login-image.png"
          alt="Login"
          fill
          className="object-cover "
        />
      </div>
      <div className="w-full md:w-1/2 flex flex-col h-full overflow-y-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-muted hover:scrollbar-thumb-muted-foreground/50 pr-2">
        <CardHeader className="mb-6 text-center p-0 shrink-0">
          <CardTitle className="text-2xl md:text-3xl text-primary font-bold">
            {t('doktorKayitBaslik') || "DOKTOR KAYIT"}
          </CardTitle>
          <CardDescription>
             {t('doktorKayitAciklama') || "MHRS Doktor Ailesine Katılın."} <br/>
             <span className="text-xs text-muted-foreground font-medium text-orange-500/80">
               ({t('doktorKayitOnayUyari') || "Hastane atamanız yönetici onayı sonrası yapılacaktır"})
             </span>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 p-0 ">
          
          <div className="space-y-1">
             <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">
               {t('kisiselBilgiler') || "Kişisel Bilgiler"}
             </p>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
               <div className="relative group">
                 <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
                 <Input name="name" placeholder={t('placeholderAdSoyad') || "Ad Soyad"} value={formData.name} onChange={handleChange} className="rounded-xl h-12 pl-10 focus-visible:ring-primary" />
               </div>
               <div className="relative group">
                 <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
                 <Input name="tc" placeholder={t('placeholderTc') || "T.C. Kimlik No"} maxLength={11} value={formData.tc} onChange={handleChange} className="rounded-xl h-12 pl-10 focus-visible:ring-primary" />
               </div>
             </div>
          </div>
          <div className="space-y-1">
             <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">
               {t('meslekiBilgiler') || "Mesleki Bilgiler"}
             </p>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative group">
                  <Stethoscope className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors z-10" size={20} />
                  <select
                      name="brans"
                      value={formData.brans}
                      onChange={handleChange}
                      className="flex w-full rounded-xl h-12 border border-input bg-background pl-10 pr-10 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 appearance-none transition-colors"
                  >
                      <option value="" disabled>{t('uzmanlikSeciniz') || "Uzmanlık Alanı Seçiniz"}</option>
                      {branslar.map((brans) => (
                          <option key={brans} value={brans}>{t(brans) || brans}</option>
                      ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
                </div>

                <div className="relative group">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors z-10" size={20} />
                  <select
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      disabled={loadingCities}
                      className="flex w-full rounded-xl h-12 border border-input bg-background pl-10 pr-10 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 appearance-none transition-colors cursor-pointer"
                  >
                      <option value="" disabled>
                        {loadingCities ? (t('sehirlerYukleniyor') || "Şehirler Yükleniyor...") : (t('sehirSeciniz') || "Şehir Seçiniz")}
                      </option>
                      {cities.map((city) => (
                          <option key={city} value={city}>{t(city) || city}</option>
                      ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
                </div>
             </div>
          </div>

          <div className="space-y-1">
             <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">
               {t('iletisim') || "İletişim"}
             </p>
             <div className="relative group">
               <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
               <Input name="email" type="email" placeholder={t('placeholderEposta') || "E-posta"} value={formData.email} onChange={handleChange} className="rounded-xl h-12 pl-10 focus-visible:ring-primary" />
             </div>
          </div>

          <div className="space-y-1">
             <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">
               {t('guvenlik') || "Güvenlik"}
             </p>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative group">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
                  <Input 
                    name="password" 
                    type={showPassword ? "text" : "password"} 
                    placeholder={t('placeholderSifre') || "Şifre"} 
                    value={formData.password} 
                    onChange={handleChange} 
                    className="rounded-xl h-12 pl-10 pr-10 focus-visible:ring-primary" 
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPassword(!showPassword)} 
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary transition-colors"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>

                <div className="relative group">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
                  <Input 
                    name="passwordConfirm" 
                    type={showPasswordConfirm ? "text" : "password"} 
                    placeholder={t('placeholderSifreTekrar') || "Şifre Tekrar"} 
                    value={formData.passwordConfirm} 
                    onChange={handleChange} 
                    className="rounded-xl h-12 pl-10 pr-10 focus-visible:ring-primary" 
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPasswordConfirm(!showPasswordConfirm)} 
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary transition-colors"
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
            className="w-full h-14 text-lg bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all rounded-2xl font-black mt-4" 
            onClick={handleSubmit} 
            disabled={loading}
          >
            {loading ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> {t('isleniyor') || "İşleniyor..."}</> : (t('kayitOl') || "Kayıt Ol")}
          </Button>
          <p className="text-sm text-center text-muted-foreground font-medium mb-2">
            {t('zatenHesabinizVarMi') || "Zaten hesabınız var mı?"}{" "}
            <Link href="/auth/giris" replace className="text-primary font-bold hover:underline">
              {t('girisYapLink') || "Giriş Yap"}
            </Link>
          </p>
        </CardFooter>
      </div>
    </Card>
  );
}