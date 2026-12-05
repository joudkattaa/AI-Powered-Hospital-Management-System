"use client";
import { useState } from "react";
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
import { Loader2, Mail } from "lucide-react"; 
import { useLanguage } from "@/context/LanguageContext";

export default function SifreUnuttum() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const { t } = useLanguage();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); 
    setError("");
    setSuccess("");

    if (!email) {
      setError("Lütfen e-posta adresinizi giriniz.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Lütfen geçerli bir e-posta adresi giriniz.");
      return;
    }
    setLoading(true);

    try {
      const res = await fetch("/api/auth/sifre-unuttum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Bir hata oluştu. Lütfen tekrar deneyiniz.");
      }

      setSuccess("Şifre sıfırlama bağlantısı e-posta adresinize gönderildi. Lütfen gelen kutunuzu kontrol ediniz.");
      setEmail(""); 

    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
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
              <CardHeader className="mb-6 text-center p-0">
                <CardTitle className="text-2xl md:text-3xl  text-[#5acad0] font-bold">
                  {t('sifremiUnuttumBaslik') || "ŞİFREMİ UNUTTUM"}
                </CardTitle>
                <CardDescription className="italic font-medium">
                  {t('sifremiUnuttumAciklama') || "Hesabınıza ait e-posta adresini giriniz, size sıfırlama bağlantısı gönderelim."}
                </CardDescription>
              </CardHeader>

          <CardContent className="p-0">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                 <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">{t('epostaDogrulama') || "E-posta Doğrulama"}</p>
                 <div className="relative group">
                   <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={20} />
                   <Input
                     type="email"
                     placeholder="ornek@email.com"
                     value={email}
                     onChange={(e) => setEmail(e.target.value)}
                     disabled={loading}
                     className="rounded-xl h-12 pl-10 focus-visible:ring-primary bg-background border-input"
                   />
                 </div>
              </div>

              {error && (
                <div className="p-4 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100 font-bold italic animate-shake">
                 {error}
              </div>
              )}
              {success && (
                <div className="p-4 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-sm rounded-xl border border-emerald-500/20 font-bold italic">
                  ✅ {success}
                </div>
              )}
              
              <Button 
                className="w-full h-12 bg-[#5acad0] hover:bg-[#48b0b6] shadow-lg shadow-[#5acad0]/20 transition-all rounded-xl font-bold text-base mt-4" 
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <>
    <Loader2 className="mr-2 rtl:mr-0 rtl:ml-2 h-5 w-5 animate-spin" />
    <span>{t('gonderiliyor') || "Gönderiliyor..."}</span>
  </>
) : (
  t('linkGonderButon') || "Şifre Sıfırlama Linki Gönder"
)}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="flex flex-col gap-3 mt-8 p-0 shrink-0 pb-2">
            <p className="text-sm text-center text-muted-foreground font-medium">
                {t('sifreyiHatirladinMi') || "Şifrenizi hatırladınız mı?"}{" "}
                <Link href="/auth/giris" className="text-primary font-bold hover:underline">
                {t('girisSayfasinaDon') || "Giriş Sayfasına Dön"}
                </Link>
            </p>
          </CardFooter>
          
        </div>
      
    </Card>
  );
}
