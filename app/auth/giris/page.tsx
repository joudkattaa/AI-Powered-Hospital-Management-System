"use client"; 

import { DemoLoginButton } from "@/components/DemoLoginButton";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, User, Lock, Eye, EyeOff } from "lucide-react"; 
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/context/LanguageContext";

export default function Giris() {
  const router = useRouter(); 
  const [tc, setTc] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { t } = useLanguage();

  const handleSubmit = async () => {
    setError("");

    if (!/^\d{11}$/.test(tc)) {
      setError("T.C. Kimlik No 11 haneli olmalıdır.");
      return;
    }

    if (!password) {
      setError("Şifre boş olamaz.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/giris', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tc, password, role: 'DOCTOR' }), 
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Giriş başarısız.');
      }
      if (data.user.status === 'PENDING') {
        setError("Hesabınız henüz onaylanmadı. Lütfen yönetici atamasını bekleyiniz.");
        setLoading(false);
        return; 
      }

      if (data.user.status === 'REJECTED') {
        setError("Hesabınız reddedilmiştir. Lütfen yönetimle iletişime geçiniz.");
        setLoading(false);
        return;
      }

      localStorage.setItem('user', JSON.stringify(data.user)); 
      router.push("/doktor"); 

    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-[90vw] flex flex-col md:flex-row gap-x-8 overflow-hidden shadow-xl  h-[calc(100vh-100px)] rounded-xl p-10">
      <div className="w-full md:w-130 relative h-64 md:h-full">
        <Image
          src="/images/login-image.png"
          alt="Login"
          fill
          className="object-cover "
        />
      </div>
      <div className="w-full md:w-1/2 flex flex-col justify-center">
        <CardHeader className="mb-6 text-center">
          <CardTitle className="text-2xl md:text-3xl  text-primary font-bold">
            {t('doktorGirisi') || "DOKTOR GİRİŞİ"}
          </CardTitle>
          <CardDescription className="italic font-medium">
            {t('not1')||"Sisteme giriş yapmak için bilgilerinizi giriniz"}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 p-0">
          <div className="relative group">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
            <Input
              name="tc"
              placeholder={t('tc')||"T.C. Kimlik No"}
              maxLength={11}
              value={tc}
              onChange={(e) => setTc(e.target.value.replace(/\D/g, ""))}
              className="h-12 rounded-xl pl-10 focus-visible:ring-primary"
            />
          </div>
          <div className="relative group">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
            <Input
              type={showPassword ? "text" : "password"}
              placeholder= {t('sifre')||"Şifre"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12 rounded-xl pl-10 pr-10 focus-visible:ring-primary"
            />
            <button 
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary transition-colors"
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          {error && (
            <p className="p-4 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100 font-bold italic animate-shake">
              {error}
            </p>
          )}
        </CardContent>

        <CardFooter className="flex flex-col gap-4 mt-8 p-0">
          <Button 
            className="w-full h-12 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all rounded-xl font-bold text-base" 
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> 
              {t('girisYapiliyor') || "Giriş Yapılıyor..."}
              </>
            ) : (
              t('girisYap') || "Giriş Yap"
            )}
          </Button>

          <DemoLoginButton role="DOCTOR" disabled={loading} />

          <div className="flex items-center justify-center gap-x-8 w-full text-sm text-gray-500 font-medium ">
            <Link href="/auth/sifre-unuttum" className="hover:underline text-primary font-bold">
              {t('sifremiUnuttum') || "Şifremi Unuttum"}
            </Link>
            <Link href="/auth/doktor-kayit" className="replace hover:underline text-primary font-bold">
              {t('yeniHesap') || "Yeni Hesap"}
            </Link>
          </div>
        </CardFooter>
      </div>
    </Card>
  );
}