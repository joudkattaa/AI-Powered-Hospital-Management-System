"use client";
import { ChangeEvent, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, ChevronDown, User, Lock, Eye, EyeOff, Mail, Stethoscope, MapPin } from "lucide-react"; // أضفنا الأيقونات الجديدة
import { useRouter } from 'next/navigation';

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

  const branslar = [
    "Dahiliye", "Kardiyoloji", "Göz Hastalıkları", 
    "Kulak Burun Boğaz", "Ortopedi", "Nöroloji", 
    "Çocuk Sağlığı", "Dermatoloji", "Psikiyatri", "Genel Cerrahi"
  ];
  const sehirler = [
    "Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Aksaray", "Amasya", "Ankara", "Antalya", "Ardahan", "Artvin", 
    "Aydın", "Balıkesir", "Bartın", "Batman", "Bayburt", "Bilecik", "Bingöl", "Bitlis", "Bolu", "Burdur", 
    "Bursa", "Çanakkale", "Çankırı", "Çorum", "Denizli", "Diyarbakır", "Düzce", "Edirne", "Elazığ", "Erzincan", 
    "Erzurum", "Eskişehir", "Gaziantep", "Giresun", "Gümüşhane", "Hakkâri", "Hatay", "Iğdır", "Isparta", "İstanbul", 
    "İzmir", "Kahramanmaraş", "Karabük", "Karaman", "Kars", "Kastamonu", "Kayseri", "Kilis", "Kırıkkale", "Kırklareli", 
    "Kırşehir", "Kocaeli", "Konya", "Kütahya", "Malatya", "Manisa", "Mardin", "Mersin", "Muğla", "Muş", 
    "Nevşehir", "Niğde", "Ordu", "Osmaniye", "Rize", "Sakarya", "Samsun", "Siirt", "Sinop", "Sivas", 
    "Şanlıurfa", "Şırnak"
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
        setError("Geçersiz T.C. Kimlik Numarası girdiniz.");
        setLoading(false);
        return;
    }
    if (!formData.brans) {
        setError("Lütfen bir uzmanlık alanı seçiniz.");
        setLoading(false);
        return;
    }
    if (!formData.city) { 
        setError("Lütfen görev yapmak istediğiniz şehri seçiniz.");
        setLoading(false);
        return;
    }
    if (formData.password.length < 6) {
        setError("Şifre en az 6 karakter olmalıdır.");
        setLoading(false);
        return;
    }
    if (formData.password !== formData.passwordConfirm) {
        setError("Şifreler birbiriyle uyuşmuyor.");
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
            throw new Error(data.message || 'Kayıt işlemi başarısız.');
        }
        alert("Kayıt Başarılı! \nHesabınız oluşturuldu. Yöneticinin hastane ataması yapması bekleniyor.");
        router.push('/auth/giris');

    } catch (err: any) {
        setError(err.message);
    } finally {
        setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-[90vw] flex flex-col md:flex-row gap-x-8 overflow-hidden shadow-xl  h-[calc(100vh-100px)] rounded-xl p-10 ">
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
            DOKTOR KAYIT
          </CardTitle>
          <CardDescription>
             MHRS Doktor Ailesine Katılın. <br/>
             <span className="text-xs text-muted-foreground font-medium text-orange-500/80">
               (Hastane atamanız yönetici onayı sonrası yapılacaktır)
             </span>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 p-0 ">
          
          <div className="space-y-1">
             <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">Kişisel Bilgiler</p>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
               <div className="relative group">
                 <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
                 <Input name="name" placeholder="Ad Soyad" value={formData.name} onChange={handleChange} className="rounded-xl h-12 pl-10 focus-visible:ring-primary" />
               </div>
               <div className="relative group">
                 <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
                 <Input name="tc" placeholder="T.C. Kimlik No" maxLength={11} value={formData.tc} onChange={handleChange} className="rounded-xl h-12 pl-10 focus-visible:ring-primary" />
               </div>
             </div>
          </div>
          <div className="space-y-1">
             <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">Mesleki Bilgiler</p>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative group">
                  <Stethoscope className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors z-10" size={20} />
                  <select
                      name="brans"
                      value={formData.brans}
                      onChange={handleChange}
                      className="flex w-full rounded-xl h-12 border border-input bg-background pl-10 pr-10 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 appearance-none transition-colors"
                  >
                      <option value="" disabled>Uzmanlık Alanı Seçiniz</option>
                      {branslar.map((brans) => (
                          <option key={brans} value={brans}>{brans}</option>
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
                      className="flex w-full rounded-xl h-12 border border-input bg-background pl-10 pr-10 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 appearance-none transition-colors"
                  >
                      <option value="" disabled>Şehir Seçiniz</option>
                      {sehirler.map((city) => (
                          <option key={city} value={city}>{city}</option>
                      ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
                </div>
             </div>
          </div>

          <div className="space-y-1">
             <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">İletişim</p>
             <div className="relative group">
               <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
               <Input name="email" type="email" placeholder="E-posta" value={formData.email} onChange={handleChange} className="rounded-xl h-12 pl-10 focus-visible:ring-primary" />
             </div>
          </div>

          <div className="space-y-1">
             <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">Güvenlik</p>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative group">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
                  <Input 
                    name="password" 
                    type={showPassword ? "text" : "password"} 
                    placeholder="Şifre" 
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
                    placeholder="Şifre Tekrar" 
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
            {loading ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> İşleniyor...</> : "Kayıt Ol"}
          </Button>
          <p className="text-sm text-center text-muted-foreground font-medium mb-2">
            Zaten hesabınız var mı?{" "}
            <Link href="/auth/giris" replace className="text-primary font-bold hover:underline">Giriş Yap</Link>
          </p>
        </CardFooter>
      </div>
    </Card>
  );
}