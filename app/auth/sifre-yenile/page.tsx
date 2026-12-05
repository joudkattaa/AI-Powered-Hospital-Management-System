"use client";

import { useState, useEffect, Suspense } from "react"; // أضفنا Suspense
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
import { ShieldAlert,Loader2 } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

// 1. المكون الذي يحتوي على المنطق (Logic)
function ResetPasswordContent() {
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
      setError("Geçersiz bağlantı.");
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
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Bir hata oluştu.");
      }

      setSuccess("Şifreniz başarıyla güncellendi! Giriş sayfasına yönlendiriliyorsunuz...");
      
      setTimeout(() => {
        router.push("/auth/giris");
      }, 3000);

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
          className="object-cover "
        />
      </div>
      <div className="w-full md:w-1/2 flex flex-col justify-center">
        <CardHeader className="mb-6 text-center">
          <CardTitle className="text-2xl md:text-3xl text-primary font-bold">
            {t('yeniSifreBaslik') || "YENİ ŞİFRE BELİRLE"}
          </CardTitle>
          <CardDescription >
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
              <div>
                <Input
                  type="password"
                  placeholder={t('sifre') || "Şifre"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Input
                  type="password"
                  placeholder={t('sifre2') || "Şifre Tekrar"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={loading}
                />
              </div>

              {error && (
                <div className="p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-100">
                  ⚠️ {error}
                </div>
              )}

              {success && (
                <div className="p-3 bg-green-50 text-green-600 text-sm rounded-md border border-green-100">
                  ✅ {success}
                </div>
              )}

              <Button 
                className="w-full text-base" 
                type="submit"
                disabled={loading || !!success}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Güncelleniyor...
                  </>
                ) : (
                  "Şifreyi Güncelle"
                )}
              </Button>
            </form>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-3 mt-6 p-0">
          <p className="text-muted-foreground text-sm">
            <Link href="/auth/giris" className="text-primary font-semibold hover:underline">
              {t('girisSayfasinaDon') || "Giriş Sayfasına Dön"}
            </Link>
          </p>
        </CardFooter>
      </div>
    </Card>
  );
}

// 2. المكون الأساسي المغلف بـ Suspense
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  );
}