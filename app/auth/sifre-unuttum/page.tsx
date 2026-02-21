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
import { Loader2 } from "lucide-react"; 

export default function SifreUnuttum() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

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

      setSuccess("Şifre sıfırlama bağlantısı e-posta adresinize gönderildi. Lütfen gelen kutunuzu (ve spam klasörünü) kontrol ediniz.");
      setEmail(""); 

    } catch (err: any) {
      setError(err.message);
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
      <div className="w-full md:w-1/2 flex flex-col justify-center">
        <CardHeader className="mb-6 text-center">
        <CardTitle className="text-3xl text-primary font-bold">
          Şifremi Unuttum
        </CardTitle>
        <CardDescription >
          Hesabınıza ait e-posta adresini giriniz, size sıfırlama bağlantısı gönderelim.
        </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-0">
          <form onSubmit={handleSubmit} >
            <div>
              <Input
                type="email"
                placeholder="ornek@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
              
            </div>
            {error && (
              <div className="p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-100">
                 {error}
              </div>
            )}
            {success && (
              <div className="p-3 bg-green-50 text-green-600 text-sm rounded-md border border-green-100">
                ✅ {success}
              </div>
            )}
            
          </form>
          </CardContent>
          <CardFooter className="flex flex-col gap-3 mt-6 p-0">
            <Button 
              className="w-full" 
              type="submit"
              disabled={loading}
            >
              {loading ? (
                <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Gönderiliyor...
                </>
                ) : (
                  "Şifre Sıfırlama Linki Gönder"
                    )}
            </Button>
            <p className="text-muted-foreground text-sm">
                Şifrenizi hatırladınız mı?{" "}
                <Link href="/auth/giris" className="text-primary font-semibold hover:underline">
                Giriş Yap
                </Link>
            </p>
            </CardFooter>
        </div>
        </Card>
  );
}

