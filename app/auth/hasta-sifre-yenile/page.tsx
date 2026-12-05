"use client";

import { useEffect, useState, Suspense } from "react"; // ضفنا Suspense
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, ShieldAlert, CheckCircle2 } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

// 1. أنشأنا مكون فرعي يحتوي على كل المنطق (Logic)
function SifreYenileForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    if (!token) {
      setError("Geçersiz veya süresi dolmuş bağlantı.");
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 6) {
      setError("Şifre en az 6 karakter olmalıdır.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Şifreler birbiriyle uyuşmuyor.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/sifre-yenile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, role: 'PATIENT' }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Bir hata oluştu.");
      }

      setSuccess("Şifreniz başarıyla güncellendi! Giriş sayfasına yönlendiriliyorsunuz...");
      
      setTimeout(() => {
        router.push("/auth/hasta-giris");
      }, 3000);

    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-[90vw] flex flex-col md:flex-row gap-x-8 overflow-hidden shadow-xl   h-[calc(100vh-100px)] rounded-xl p-10">
      <div className="w-full md:w-130 relative h-64 md:h-full">
              <Image
                src="/images/login-image.png"
                alt="Login"
                fill
                className="object-cover "
              />
            </div>
      <div className="w-full md:w-1/2 flex flex-col justify-center">
        <CardHeader className="mb-6 text-center p-0">
          <CardTitle className="text-2xl md:text-3xl  text-[#5acad0] font-bold">
            {t('yeniSifreBaslik') || "YENİ ŞİFRE BELİRLE"}
          </CardTitle>
          <CardDescription className="italic font-medium">
            {t('yeniSifreAciklama') || "Lütfen hesabınız için güvenli ve yeni bir şifre giriniz."}
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0 space-y-4">
          {!token ? (
            <div className="p-4 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100 flex items-center gap-3 font-bold italic">
              <ShieldAlert size={20} />
              <span>{t('gecersizLinkHatasi') || "Hata: Geçersiz sıfırlama kodu. Lütfen yeni bir link isteyin."}</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase ml-1 italic">Yeni Şifre</p>
                <Input
                  type="password"
                  placeholder={t('sifre') || "Şifre"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading || !!success}
                  className="h-12 rounded-xl focus-visible:ring-[#5acad0]"
                />
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase ml-1 italic">Şifre Tekrar</p>
                <Input
                  type="password"
                  placeholder= {t('sifre2') || "Şifre Tekrar"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={loading || !!success}
                  className="h-12 rounded-xl focus-visible:ring-[#5acad0]"
                />
              </div>

              {error && (
                <div className="p-4 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100 font-bold italic animate-shake">
                  ⚠️ {error}
                </div>
              )}

              {success && (
                <div className="p-4 bg-green-50 text-green-600 text-sm rounded-xl border border-green-100 font-bold italic flex items-center gap-2">
                  <CheckCircle2 size={18} /> {success}
                </div>
              )}

              <Button 
                className="w-full h-12 bg-[#5acad0] hover:bg-[#48b0b6] shadow-lg shadow-[#5acad0]/20 transition-all rounded-xl font-bold text-base mt-4" 
                type="submit"
                disabled={loading || !!success}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 rtl:mr-0 rtl:ml-2 h-5 w-5 animate-spin" />
                    {t('guncelleniyor') || "Güncelleniyor..."}
                  </>
                ) : (
                  t('sifreGuncelleButon') || "Şifreyi Güncelle"
                )}
              </Button>
            </form>
          )}
        </CardContent>

        <CardFooter className="flex flex-col gap-3 mt-8 p-0 shrink-0">
          <p className="text-muted-foreground text-sm font-medium">
            <Link href="/auth/hasta-giris" className="text-[#5acad0] font-bold hover:underline">
              {t('girisSayfasinaDon') || "Giriş Sayfasına Dön"}
            </Link>
          </p>
        </CardFooter>
      </div>
    </Card>
  );
}

export default function HastaSifreYenilePage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-[#5acad0]" />
      </div>
    }>
      <SifreYenileForm />
    </Suspense>
  );
}