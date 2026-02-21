"use client"; 
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2} from "lucide-react"; 
import {Card,CardHeader,CardTitle,CardContent,CardFooter,CardDescription,} 
from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function Giris() {
  const router = useRouter(); 
  const [tc, setTc] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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

    } catch (err: any) {
      setError(err.message);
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
          className="object-cover"
        />
      </div>
      <div className="w-full md:w-1/2 flex flex-col justify-center">
        <CardHeader className="mb-6 text-center">
          <CardTitle className="text-3xl text-primary font-bold">
            Doktor Girişi
          </CardTitle>
          <CardDescription>Sisteme giriş yapmak için bilgilerinizi giriniz</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 p-0">
          <Input
            name="tc"
            placeholder="T.C. Kimlik No"
            maxLength={11}
            value={tc}
            onChange={(e) => setTc(e.target.value.replace(/\D/g, ""))}
            
          />
          <Input
            type="password"
            placeholder="Şifre"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            
          />

          {error && (
            <p className="p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-100">{error}</p>
          )}
        </CardContent>

        <CardFooter className="flex flex-col gap-3 mt-6 p-0">
          <Button className="w-full" onClick={handleSubmit}
            disabled={loading}>
            {loading ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" />Giriş Yapılıyor...</> : "Giriş Yap"}</Button>

          <div className="flex items-center justify-center gap-x-8 w-full text-sm text-gray-600">
            <Link href="/auth/sifre-unuttum" className="hover:underline text-primary">Şifremi Unuttum</Link>
            <Link href="/auth/doktor-kayit" className="replace hover:underline text-primary">Yeni Hesap</Link>
          </div>
        </CardFooter>
      </div>
    </Card>
  );
}