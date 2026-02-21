"use client";
import { ChangeEvent, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, ChevronDown } from "lucide-react"; 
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
  const branslar = [
    "Dahiliye", "Kardiyoloji", "Göz Hastalıkları", 
    "Kulak Burun Boğaz", "Ortopedi", "Nöroloji", 
    "Çocuk Sağlığı", "Dermatoloji", "Psikiyatri", "Genel Cerrahi"
  ];
  const sehirler = [
    "İstanbul", "Ankara", "İzmir", "Bursa", 
    "Antalya", "Adana", "Gaziantep", "Konya"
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
                brans: formData.brans,
                city: formData.city,
                password: formData.password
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
                className="object-cover"
              />
            </div>

      <div className="w-full md:w-1/2 flex flex-col h-full overflow-y-auto scrollbar-thin scrollbar-track-transparent">
        <CardHeader className="mb-6 text-center p-0 shrink-0">
          <CardTitle className="text-3xl text-primary font-bold">
            Doktor Kayıt
          </CardTitle>
          <CardDescription>
             MHRS Doktor Ailesine Katılın. <br/>
             <span className="text-xs text-muted-foreground font-medium text-orange-500/80">
               (Hastane atamanız yönetici onayı sonrası yapılacaktır)
             </span>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 p-0 ">
          <Input name="name" placeholder="Ad Soyad" onChange={handleChange}  />
          
          <Input name="tc" placeholder="T.C. Kimlik No" maxLength={11} value={formData.tc} onChange={handleChange}  />
          
          <div className="relative">
            <select
                name="brans"
                value={formData.brans}
                onChange={handleChange}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 appearance-none"
            >
                <option value="" disabled>Uzmanlık Alanı Seçiniz</option>
                {branslar.map((brans) => (
                    <option key={brans} value={brans}>{brans}</option>
                ))}
            </select>
            <ChevronDown className="absolute right-3 top-3.5 h-4 w-4 opacity-50 pointer-events-none" />
          </div>
          <div className="relative">
            <select
                name="city"
                value={formData.city}
                onChange={handleChange}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 appearance-none"
            >
                <option value="" disabled>Şehir Seçiniz</option>
                {sehirler.map((city) => (
                    <option key={city} value={city}>{city}</option>
                ))}
            </select>
            <ChevronDown className="absolute right-3 top-3.5 h-4 w-4 opacity-50 pointer-events-none" />
          </div>

          <Input name="email" type="email" placeholder="E-posta" onChange={handleChange} />
          <Input name="password" type="password" placeholder="Şifre" onChange={handleChange} />
          <Input name="passwordConfirm" type="password" placeholder="Şifre Tekrar" onChange={handleChange}  />

          {error && <p className="text-sm text-destructive font-medium bg-destructive/10 p-3 rounded-md border border-destructive/20">{error}</p>}
        </CardContent>

        <CardFooter className="flex flex-col gap-3 mt-8 p-0 shrink-0">
          <Button className="w-full text-lg shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all" onClick={handleSubmit} disabled={loading}>
            {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> İşleniyor...</> : "Kayıt Ol"}
          </Button>
          <p className="text-sm text-center text-muted-foreground">
            Hesabınız var mı?{" "}
            <Link href="/auth/giris" replace className="text-primary font-semibold hover:underline">Giriş Yap</Link>
          </p>
        </CardFooter>
      </div>
    </Card>
  );
}