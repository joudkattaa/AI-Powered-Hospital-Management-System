"use client";

import { DemoLoginButton } from "@/components/DemoLoginButton";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, User, Eye, EyeOff, ShieldAlert, ChevronLeft } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { ModeToggle } from "@/components/ModeToggle"; 

export default function YoneticiGiris() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch('/api/auth/admin-login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (!response.ok) throw new Error('Kullanıcı adı veya şifre hatalı!');
      localStorage.removeItem('user');
      router.push('/yonetici/yonetici-sayfasi');
      router.refresh();
    } catch {
      setError('Kullanıcı adı veya şifre hatalı!');
      setLoading(false);
    }
  };
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-500">
      <Link 
        href="/" 
        className="absolute top-6 left-6 z-50 p-2 rounded-full bg-card/50 backdrop-blur border border-border hover:bg-primary/10 hover:text-primary transition-all duration-300 group"
        title="Ana Sayfaya Dön"
      >
        <ChevronLeft size={24} className="group-hover:-translate-x-1 transition-transform" />
      </Link>
      <div className="absolute top-6 right-6 z-50">
        <ModeToggle />
      </div>
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full blur-[120px] bg-primary/20 transition-all duration-500 animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full blur-[120px] bg-blue-500/10 transition-all duration-500"></div>
      </div>
      
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03] dark:opacity-[0.07] pointer-events-none"></div>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="bg-card/80 backdrop-blur-xl border border-border w-full max-w-md p-8 rounded-3xl shadow-2xl relative z-10"
      >
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-primary/20 shadow-lg shadow-primary/10">
            <Lock size={32} className="text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground tracking-wide">Yönetici Paneli</h1>
          <p className="text-muted-foreground text-sm mt-1">Sisteme erişmek için kimliğinizi doğrulayın</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-2">
          
          <div className="space-y-2">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">Kullanıcı Adı</label>
            <div className="relative group">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition" size={20} />
              <input 
                type="text" 
                required
                className="w-full bg-background/50 border border-input rounded-xl py-2 pl-12 pr-4 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition placeholder:text-muted-foreground/50"
                placeholder="admin"
                value={formData.username}
                onChange={(e) => setFormData({...formData, username: e.target.value})}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">Şifre</label>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition" size={20} />
              <input 
                type={showPassword ? "text" : "password"} 
                required
                className="w-full bg-background/50 border border-input rounded-xl py-2 pl-12 pr-12 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition placeholder:text-muted-foreground/50"
                placeholder="••••••"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>
            
          {error && (
            <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-lg border border-destructive/20 font-medium text-center">
                {error}
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-2 rounded-xl transition-all shadow-lg shadow-primary/25 active:scale-95 flex items-center justify-center gap-2 mt-4">
            {loading ? (
              <span className="animate-pulse">Doğrulanıyor...</span>
            ) : (
              <>
                <span>Giriş Yap</span>
                <ShieldAlert size={18} />
              </>
            )}
          </button>
          <DemoLoginButton role="ADMIN" disabled={loading} />
        </form>
        <div className="mt-8 text-center">
            <p className="text-xs text-muted-foreground/70">
                Bu alan sadece yetkili personel içindir. <br />
            </p>
        </div>

      </motion.div>
    </div>
  );
}
