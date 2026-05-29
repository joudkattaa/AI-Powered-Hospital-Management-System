"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { 
  Navigation,Stethoscope, MapPin, Sparkles, ChevronRight, ArrowLeft, 
  Bot,Home, Building2, User, CalendarDays, Clock, CheckCircle2, Map, Loader2,
  CalendarPlus,
  FileText,History,
  UploadCloud
  
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/context/LanguageContext";


const HospitalMap = dynamic(() => import('@/components/HospitalMap'), { 
    ssr: false,
    loading: () => <div className="h-[500px] w-full bg-slate-100 animate-pulse rounded-3xl flex items-center justify-center">Harita Yükleniyor...</div>
  });
export default function RandevuAl() {
  const [aktifAdim, setAktifAdim] = useState<"secim" | "konum" | "asistan" | "poliklinik" | "">("secim");
  const [dbDoktorlar, setDbDoktorlar] = useState<any[]>([]);
  const [iller, setIller] = useState<string[]>([]);
  const [poliklinikler, setPoliklinikler] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const [secilenIl, setSecilenIl] = useState("");
  const [secilenPoliklinik, setSecilenPoliklinik] = useState("");
  const [secilenDoktor, setSecilenDoktor] = useState<any>(null);
  const [secilenTarih, setSecilenTarih] = useState("");
  const [secilenSaat, setSecilenSaat] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hastaSehir, setHastaSehir] = useState("");
  const [hastaNotu, setHastaNotu] = useState("");
  const [tahlilDosyasi, setTahlilDosyasi] = useState<File | null>(null);
  const searchParams = useSearchParams();
  const hospitalNameFromUrl = searchParams.get('hospitalName');
  const [hastaneler, setHastaneler] = useState([]);
  const [hastaAciliyet, setHastaAciliyet] = useState("Normal");

const konumAfsinaGoreFiltrele = async () => {
  // 1. محاولة سحب البيانات المخزنة مسبقاً في الـ LocalStorage بلمح البصر
  const cachedHastaneler = localStorage.getItem("yakinHastaneler");
  
  if (cachedHastaneler) {
    setHastaneler(JSON.parse(cachedHastaneler));
  } else {
    // 2. خطة احتياطية (Fallback): نطلبها مباشرة من الـ API 
    try {
      // 🌟 التعديل هنا: استخدام المسار الإنجليزي الصحيح لمشروعك
      const response = await fetch('/api/hospitals'); 
      const data = await response.json();
      setHastaneler(data);
    } catch (error) {
      console.error("Hastaneler getirilirken hata oluştu:", error);
    }
  }
};

  const { t ,locale} = useLanguage();

useEffect(() => {
  const storedUser = localStorage.getItem("user");
  if (storedUser) {
    const userData = JSON.parse(storedUser);
    const city = userData.city || userData.sehir || "";
    setHastaSehir(city);
    setSecilenIl(city); 
  }
}, []);

const [asistanInput, setAsistanInput] = useState("");
const [isAsistanLoading, setIsAsistanLoading] = useState(false);
const [asistanMessages, setAsistanMessages] = useState<any[]>([
  {
    role: "assistant",
    content: t('asistanKarsilamaMsg') || "Merhaba! Şikayetlerinizi kısaca yazın, sizi en doğru polikliniğe yönlendireyim. 🩺",
  },
]);
const messagesEndRef = useRef<HTMLDivElement>(null);

useEffect(() => {
  messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
}, [asistanMessages]);

const [uygunSaatler, setUygunSaatler] = useState<string[]>([]);
const [saatYukleniyor, setSaatYukleniyor] = useState(false);

useEffect(() => {
  const fetchDoktorlar = async () => {
    setIsLoading(true);
    
    try {
      const res = await fetch('/api/doktorlar');
      if (res.ok) {
        const data = await res.json();
        setDbDoktorlar(data);
        const uniqueIller = Array.from(new Set(data.map((d: any) => d.sehir))).filter(Boolean) as string[];
        setIller(uniqueIller.sort((a, b) => a.localeCompare(b, 'tr')));

        const uniquePol = Array.from(new Set(data.map((d: any) => d.poliklinik))).filter(Boolean) as string[];
        setPoliklinikler(uniquePol.sort((a, b) => a.localeCompare(b, 'tr')));
      }
    } catch (error) {
      console.error("Doktorlar çekilirken hata:", error);
    } finally {
      setIsLoading(false);
    }
  };
  fetchDoktorlar();
}, []);

useEffect(() => {
  if (hospitalNameFromUrl) {
    console.log("Haritadan gelen hastane ismi:", hospitalNameFromUrl);
    setAktifAdim("poliklinik"); 

    if (dbDoktorlar.length > 0) {
      const doctorInHospital = dbDoktorlar.find(d => 
        d.hospital === hospitalNameFromUrl
      );

      if (doctorInHospital) {
        setHastaSehir(doctorInHospital.sehir); 
      } else {
        console.warn("Mevcut hastanede kayıtlı doktor bulunamadı.");
      }
    }
  }
}, [hospitalNameFromUrl, dbDoktorlar]);

useEffect(() => {
  const fetchSaatler = async () => {
    if (secilenDoktor && secilenTarih) {
      setSaatYukleniyor(true);
      try {
        const res = await fetch(`/api/uygun-saatler?doktor_id=${secilenDoktor.id}&tarih=${secilenTarih}`);
        if (res.ok) {
          const data = await res.json();
          setUygunSaatler(data);
        }
      } catch (error) {
        console.error("Saatler çekilemedi:", error);
      } finally {
        setSaatYukleniyor(false);
      }
    } else {
      setUygunSaatler([]); 
    }
  };

  fetchSaatler();
}, [secilenDoktor, secilenTarih]); 

const handleGeriDon = () => {
  const hastaneHaritadanGeldiyse = searchParams.get("hospitalName");

  if (hastaneHaritadanGeldiyse) {
    // 1. تنظيف الرابط من البارامتر الخاص باسم المستشفى
    router.push("/hasta/randevu-al"); 
    // 2. إعادة توجيه واجهة المستخدم إلى قسم الخريطة مباشرة
    setAktifAdim("konum");
    setSecilenPoliklinik("");
    setSecilenDoktor(null);
    setSecilenTarih("");
    setSecilenSaat("");
  } else {
    // الوضع الطبيعي في حال لم يكن المريض قادماً من الخريطة
    setAktifAdim("secim");
    setSecilenIl("");
    setSecilenPoliklinik("");
    setSecilenDoktor(null);
    setSecilenTarih("");
    setSecilenSaat("");
  }
};
const handleRandevuOnayla = async () => {
  setIsSubmitting(true);
  
  try {
    const storedUser = localStorage.getItem("user");
    if (!storedUser) {
      alert(t('uyariOnceGirisYap') || "Lütfen önce giriş yapın.");
      setIsSubmitting(false);
      return;
    }
    const patientId = JSON.parse(storedUser).id;
    let aiOzet = t('hastaEkBilgiGirmemis') || "Hasta ek bilgi girmemiştir."; 
    
if ((hastaNotu && hastaNotu.trim() !== "") || tahlilDosyasi) {
  try {
    const aiFormData = new FormData();
    aiFormData.append("text", hastaNotu || "");
    
    if (tahlilDosyasi) {
      aiFormData.append("file", tahlilDosyasi);
    }
    
    // 🌟 YENİ: Aktif dil kodunu FormData'ya ekliyoruz (ar, en, tr)
    aiFormData.append("dil", locale);

    const aiRes = await fetch("/api/tahlil-ozeti", {
      method: "POST",
      body: aiFormData, 
    });
    
    if (aiRes.ok) {
      const aiData = await aiRes.json();
      aiOzet = aiData.summary; 
    } else {
      aiOzet = t('hataAiOzetiOlusturulamadi') || "AI özeti oluşturulamadı, ancak bilgiler iletildi.";
    }
  } catch (e) {
    console.error("AI Servis Hatası:", e);
    aiOzet = t('hataAiServisineUlasilamadi') || "AI servisine ulaşılamadı.";
  }
}

// 🌟 أضيفي هذا السطر لنرى ماذا نرسل لقاعدة البيانات
console.log("📤 جاري إرسال الحجز للباك إند بحالة:", hastaAciliyet);

const res = await fetch('/api/randevu-olustur', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    patient_id: patientId,
    doctor_id: secilenDoktor.id,
    tarih: secilenTarih,
    saat: secilenSaat,
    notes: hastaNotu,      
    ai_ozet: aiOzet,
    urgency: hastaAciliyet // هل هذا السطر موجود لديكِ بالضبط هكذا؟
  })
});

    if (res.ok) {
      alert(t('randevuBasariylaOlusturulduAlert') || "Randevunuz başarıyla oluşturuldu! 🎉");
      
      // 1. تصفير جميع المدخلات (States)
      setHastaNotu("");
      setTahlilDosyasi(null);
      setHastaAciliyet("Normal"); // إعادة تعيين الاستعجال للطبيعي
      
      // 2. إعادة المريض لصفحة "اختيار الموعد" أو "بداية الحجز"
      // إذا كانت صفحة اختيار الموعد هي نفسها صفحة الحجز، نقوم بعمل reload أو إعادة تعيين الـ State
      window.location.reload(); 
      
      // أو إذا كان لديكِ state للخطوات (مثل step 1, step 2):
      // setStep(1); 
    }else {
      alert(t('hataRandevuOlusturulurken') || "Randevu oluşturulurken bir hata oluştu.");
    }
  } catch (error) {
    console.error("Hata:", error);
  } finally {
    setIsSubmitting(false);
  }
};

const aktifPoliklinikler = Array.from(new Set(
  dbDoktorlar
    .filter(doktor => {
      if (hospitalNameFromUrl) {
        return doktor.hospital === hospitalNameFromUrl;
      }
      return doktor.sehir === hastaSehir;
    })
    .map(d => d.poliklinik)
)).filter(Boolean) as string[];

const filtrelenmisDoktorlar = dbDoktorlar.filter(doktor => {
  const clinicMatch = doktor.poliklinik === secilenPoliklinik;
  
  if (hospitalNameFromUrl) {
    return clinicMatch && doktor.hospital === hospitalNameFromUrl;
  }
  
  return doktor.sehir === hastaSehir && clinicMatch;
});
  
const handleAsistanSend = async () => {
  if (!asistanInput.trim()) return;

  const userMsg = asistanInput.trim();
  setAsistanInput("");
  setAsistanMessages((prev) => [...prev, { role: "user", content: userMsg }]);
  setIsAsistanLoading(true);

  try {
    const res = await fetch("/api/yapay-zeka", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: userMsg }),
    });

    if (res.ok) {
      const data = await res.json();
      let reply = data.reply; 

      const clinicMatch = reply.match(/\[POLIKLINIK:\s*(.*?)\]/);
      const suggestedClinic = clinicMatch ? clinicMatch[1] : "";
      const urgencyMatch = reply.match(/\[ACILIYET:\s*(.*?)\]/);
const urgencyLevel = urgencyMatch ? urgencyMatch[1] : "Normal";

// 🌟 أضيفي هذا السطر لنرى هل التقط كلمة Yüksek أم لا
console.log("🚨 الذكاء الاصطناعي يقول الاستعجال هو:", urgencyLevel); 

setHastaAciliyet(urgencyLevel);

      let cleanReply = reply;
      if (clinicMatch) {
        cleanReply = cleanReply.replace(clinicMatch[0], suggestedClinic);
      }
      cleanReply = cleanReply.replace(/\[.*?\]/g, "").trim();

      setAsistanMessages((prev) => [
        ...prev,
        { 
          role: "assistant", 
          content: cleanReply, 
          suggestedClinic: suggestedClinic,
          urgency: urgencyLevel 
        },
      ]);
    } 
    else {
      setAsistanMessages((prev) => [...prev, { role: "assistant", content: t('asistanBaglantiHatasi') || "Üzgünüm, şu an bağlantı kuramıyorum." }]);
    }
  } catch (error) {
    setAsistanMessages((prev) => [...prev, { role: "assistant", content: t('asistanGenelHata') || "Bir hata oluştu." }]);
  } finally {
    setIsAsistanLoading(false);
  }
};

useEffect(() => {
  if (aktifAdim === "asistan") {
    setAsistanMessages([
      {
        role: "assistant",
        content: t('asistanKarsilamaMsg') || "Merhaba! Şikayetlerinizi kısaca yazın, sizi en doğru polikliniğe yönlendireyim. 🩺",
      },
    ]);
    setAsistanInput("");
  }
}, [aktifAdim]);

  return (
    <div className="p-6 md:p-10 space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-32">
      {aktifAdim === "secim" && (
        <>
<div className="relative flex flex-col items-center justify-center mb-10 mt-2">      
  <div className="absolute left-0 top-0 md:top-1/2 md:-translate-y-1/2 rtl:left-auto rtl:right-0">
    <Button 
      variant="ghost" 
      className="rounded-xl hover:bg-muted text-muted-foreground h-12 w-12 p-0"
      onClick={() => router.push("/hasta/hasta-sayfasi")}
    >
       <ArrowLeft size={24} className="rtl:rotate-180" />
    </Button>
  </div>
  <div className="flex flex-row items-center gap-2 text-center px-12 mt-8 md:mt-0">
    <div className="w-10 h-10 rounded-[1rem] bg-primary/10 text-primary flex items-center justify-center mb-1 shadow-sm">
      <CalendarPlus size={20} />
    </div>
    <h1 className="text-2xl md:text-2xl font-black text-primary tracking-tight">
      {t('yeniRandevuAlBaslik') || "Yeni Randevu Al"}
    </h1>
  </div>
  <p className="text-muted-foreground font-medium text-xs md:text-sm max-w-[250px] md:max-w-none text-center">
    {t('randevuYontemSecimiAciklama') || "Size en uygun randevu alma yöntemini seçiniz."}
  </p>
</div>

<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
  {/* Polikliniğe Göre Kartı */}
  <Card 
    onClick={() => setAktifAdim("poliklinik")}
    className="p-8 rounded-[2rem] border-border bg-card shadow-sm hover:shadow-xl hover:border-primary/50 transition-all cursor-pointer group flex flex-col justify-between h-80"
  >
    <div>
      <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
        <Stethoscope size={32} />
      </div>
      <h3 className="text-xl font-black text-foreground mb-2">
        {t('poliklinigeGoreBaslik') || "Polikliniğe Göre"}
      </h3>
      <p className="text-muted-foreground text-sm font-medium">
        {t('poliklinigeGoreAciklama') || "Hastalığınıza uygun uzmanlık alanını (Örn: Dahiliye, Göz) seçerek randevu alın."}
      </p>
    </div>
    <div className="flex items-center text-primary font-bold text-sm group-hover:translate-x-2 rtl:group-hover:-translate-x-2 transition-transform mt-4">
      {t('buYontemleDevamEt') || "Bu yöntemle devam et"} 
      <ChevronRight size={18} className="ml-1 rtl:rotate-180" />
    </div>
  </Card>

{/* Seçenek 2: Konuma Göre */}
<Card 
  onClick={() => setAktifAdim("konum")}
  className={`p-8 rounded-[2rem] border-2 transition-all cursor-pointer group flex flex-col justify-between h-80 ${
    (aktifAdim as string) === "konum"
    ? "border-emerald-500 bg-emerald-50/10 shadow-lg shadow-emerald-500/10" 
    : "border-border bg-card hover:shadow-xl hover:border-emerald-500/50"
  }`}
>
  <div>
    <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
      <MapPin size={32} />
    </div>
    <h3 className="text-xl font-black text-foreground mb-2">
      {t('konumaGoreBaslik') || "Konuma Göre"}
    </h3>
    <p className="text-muted-foreground text-sm font-medium">
      {t('konumaGoreAciklama') || "Size en yakın şehri ve hastaneyi seçerek o hastanedeki doktorlardan randevu alın."}
    </p>
  </div>
  <div className="flex items-center text-emerald-500 font-bold text-sm group-hover:translate-x-2 rtl:group-hover:-translate-x-2 transition-transform mt-4">
    {t('buYontemleDevamEt') || "Bu yöntemle devam et"} 
    <ChevronRight size={18} className="ml-1 rtl:rotate-180" />
  </div>
</Card>

{/* Seçenek 3: Akıllı Asistan (Yapay Zeka) */}
<Card 
  onClick={() => setAktifAdim("asistan")}
  className="relative p-8 rounded-[2rem] border-transparent shadow-lg hover:shadow-2xl transition-all cursor-pointer group flex flex-col justify-between h-80 bg-gradient-to-br from-indigo-500 to-purple-600 text-white overflow-hidden"
>
  <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full blur-2xl group-hover:opacity-20 transition-opacity"></div>
  
  <div className="relative z-10">
    <div className="flex justify-between items-start mb-6">
      <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center group-hover:scale-110 transition-transform shadow-inner">
        <Sparkles size={32} className="text-white" />
      </div>
      <Badge className="bg-white/20 hover:bg-white/30 text-white border-none font-bold uppercase tracking-wider text-[10px]">
        {t('yeniEtiketi') || "Yeni"}
      </Badge>
    </div>
    <h3 className="text-xl font-black mb-2">{t('akilliAsistanBaslik') || "Akıllı Asistan"}</h3>
    <p className="text-white/80 text-sm font-medium">
      {t('akilliAsistanAciklama') || "Nereye gideceğinizi bilmiyor musunuz? Şikayetinizi yazın, yapay zeka sizi en doğru doktora yönlendirsin."}
    </p>
  </div>
  <div className="relative z-10 flex items-center font-bold text-sm group-hover:translate-x-2 rtl:group-hover:-translate-x-2 transition-transform">
    {t('asistanlaKonusButon') || "Asistanla konuş"} 
    <ChevronRight size={18} className="ml-1 rtl:rotate-180" />
  </div>
</Card>
</div>
</>
)}
{aktifAdim !== "secim" && (
  <div className="flex items-center gap-4 mb-6">
    <Button 
      variant="ghost" 
      onClick={handleGeriDon}
      className="rounded-xl hover:bg-muted text-muted-foreground h-12 w-12 p-0"
    >
      <ArrowLeft size={24} className="rtl:rotate-180" />
    </Button>
    <div>
      <h2 className="text-2xl font-black text-primary">
        {aktifAdim === "poliklinik" && (t('poliklinigeGoreRandevuBaslik') || "Polikliniğe Göre Randevu")}
        {aktifAdim === "konum" && (t('konumaGoreRandevuBaslik') || "Konuma Göre Randevu")}
        {aktifAdim === "asistan" && (t('asistanlaRandevuBaslik') || "Akıllı Asistan ile Randevu")}
      </h2>
    </div>
  </div>
)}

{aktifAdim === "poliklinik" && (
  <div className="space-y-6">
    {isLoading ? (
      <Card className="p-10 rounded-[2rem] border-border bg-card shadow-sm flex flex-col items-center justify-center h-64 border-dashed border-2">
        <Loader2 size={48} className="text-primary/50 mb-4 animate-spin" />
        <p className="text-lg font-bold text-muted-foreground">{t('doktorlarYukleniyor') || "Sistemdeki doktorlar yükleniyor..."}</p>
      </Card>
    ) : (
      <>
        {/* بطاقة الموقع التلقائي (تثبيت المدينة) */}
        <Card className="p-6 md:p-8 rounded-[2rem] border-border bg-card shadow-sm animate-in fade-in duration-500">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
                <MapPin size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">{t('kayitliSehrinizEtiketi') || "Kayıtlı Şehriniz"}</p>
                <h2 className="text-xl font-black text-foreground">{hastaSehir || t('yukleniyor') || "Yükleniyor..."}</h2>
              </div>
            </div>
            <Badge className="bg-emerald-500/10 text-emerald-600 border-none font-bold py-1 px-3">
              {t('konumaGoreFiltrelendi') || "Konumunuza Göre Filtrelendi"}
            </Badge>
          </div>
        </Card>
        {hastaSehir && (
          <Card className="p-6 md:p-8 rounded-[2.5rem] border-border bg-card shadow-sm animate-in zoom-in-95 duration-500">
  <h3 className="text-xl font-black text-foreground mb-6 flex items-center gap-3">
    <span className="bg-primary text-white w-9 h-9 rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">1</span> 
    {t('poliklinikSecinizBaslik') || "Poliklinik Seçiniz"}
  </h3>
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
    {aktifPoliklinikler.map((pol) => (
      <Button 
        key={pol} 
        variant={secilenPoliklinik === pol ? "default" : "outline"}
        onClick={() => { 
          setSecilenPoliklinik(pol); 
          setSecilenDoktor(null); 
          setSecilenTarih(""); 
          setSecilenSaat(""); 
        }}
        className={` h-auto min-h-[4rem] py-4 px-4 rounded-2xl font-bold transition-all whitespace-normal text-center flex items-center justify-center leading-5
          ${secilenPoliklinik === pol 
          ? " bg-primary text-white shadow-xl scale-105" 
          : "hover:border-primary/50 hover:bg-primary/5"}`}
      >
        {t(pol) || pol} {/* التعديل هنا لترجمة اسم العيادة */}
      </Button>
    ))}
  </div>
</Card>
        )}
        {secilenPoliklinik && (
          <Card className="p-6 md:p-8 rounded-[2.5rem] border-border bg-card shadow-sm animate-in slide-in-from-top-6 duration-500">
            <h3 className="text-xl font-black text-foreground mb-6 flex items-center gap-3">
              <span className="bg-primary text-white w-9 h-9 rounded-xl flex items-center justify-center">2</span> 
              {t('uzmanlarBaslik').replace('{{clinic}}', secilenPoliklinik).replace('{{city}}', hastaSehir)}
            </h3>
            
            {filtrelenmisDoktorlar.length === 0 ? (
              <div className="p-8 rounded-[2rem] bg-amber-500/5 text-amber-600 border border-amber-500/20 text-center">
                <p className="font-black text-lg">⚠️ {t('uzgunuz') || "Üzgünüz!"}</p>
                <p className="font-medium">{t('doktorBulunamadiMesaji').replace('{{city}}', hastaSehir)}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filtrelenmisDoktorlar.map((doktor) => (
                  <div 
                    key={doktor.id} 
                    onClick={() => { setSecilenDoktor(doktor); setSecilenTarih(""); setSecilenSaat(""); }}
                    className={`p-5 rounded-[2rem] border-2 cursor-pointer transition-all flex items-center gap-5 ${secilenDoktor?.id === doktor.id ? "border-primary bg-primary/5 shadow-md" : "border-border hover:border-primary/40 bg-background"}`}
                  >
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl ${secilenDoktor?.id === doktor.id ? "bg-primary text-white" : "bg-muted text-muted-foreground"}`}>
                      {doktor.isim.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <p className="font-black text-lg">{doktor.isim}</p>
                      <div className="flex items-center gap-2 text-muted-foreground mt-1">
                        <Building2 size={14} className="text-emerald-500" />
                        <p className="text-xs font-bold uppercase tracking-wider">{doktor.hospital || t('devletHastanesi') || "Devlet Hastanesi"}</p>
                      </div>
                    </div>
                    {secilenDoktor?.id === doktor.id && <CheckCircle2 className="text-primary" size={24} />}
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
        {secilenDoktor && (
          <Card className="p-6 md:p-8 rounded-[2.5rem] border-border bg-card shadow-sm animate-in fade-in slide-in-from-top-4 duration-500">
            <h3 className="text-lg font-black text-foreground mb-4 flex items-center gap-2">
              <span className="bg-primary text-primary-foreground w-8 h-8 rounded-full flex items-center justify-center text-sm">4</span>
              {t('tarihVeSaatSeciniz') || "Tarih ve Saat Seçiniz"}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1 mb-2 block">{t('randevuTarihiEtiketi') || "Randevu Tarihi"}</label>
                <div className="relative group">
                  <CalendarDays className="absolute left-4 top-1/2 -translate-y-1/2 text-primary" size={20} />
                  <Input type="date" value={secilenTarih} onChange={(e) => { setSecilenTarih(e.target.value); setSecilenSaat(""); }} min={new Date().toISOString().split('T')[0]} className="h-14 rounded-2xl pl-12 pr-4 bg-background border-primary/30 focus-visible:ring-primary font-bold text-foreground cursor-pointer" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1 mb-2 block">{t('uygunSaatlerEtiketi') || "Uygun Saatler"}</label>
                {!secilenTarih ? (
                  <div className="h-14 rounded-2xl border border-dashed border-border flex items-center justify-center bg-muted/30 text-muted-foreground text-sm font-medium">{t('onceTarihSeciniz') || "Önce tarih seçiniz"}</div>
                ) : saatYukleniyor ? (
                  <div className="flex items-center justify-center h-20 text-primary">
                      <Loader2 className="animate-spin mr-2" /> {t('saatlerYukleniyor') || "Saatler yükleniyor..."}
                  </div>
                ) : uygunSaatler.length === 0 ? (
                  <div className="h-14 rounded-2xl border border-red-200 bg-red-50 text-red-500 flex items-center justify-center text-sm font-bold">
                      {t('buTarihteUygunSaatYok') || "Bu tarihte uygun saat bulunmuyor."}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 h-48 overflow-y-auto scrollbar-thin pr-2">
                    {(() => {
                      const guncelSaatler = uygunSaatler.filter((saat) => {
                        const bugun = new Date().toISOString().split('T')[0];
                        if (secilenTarih > bugun) return true;   
                        if (secilenTarih === bugun) {
                          const simdi = new Date();
                          const suAnkiSaat = simdi.getHours();
                          const suAnkiDakika = simdi.getMinutes();
                          const [dilimSaat, dilimDakika] = saat.split(':').map(Number);
                          const slotDakikaToplami = dilimSaat * 60 + dilimDakika;
                          const suAnkiDakikaToplami = suAnkiSaat * 60 + suAnkiDakika;
                          return slotDakikaToplami > suAnkiDakikaToplami;
                        }
                        return false; 
                      });
                      if (guncelSaatler.length === 0) {
                        return (
                          <div className="col-span-3 sm:col-span-4 h-14 rounded-2xl border border-amber-200 bg-amber-50 text-amber-600 flex items-center justify-center text-sm font-bold text-center px-2">
                            {t('bugunIcinSaatKalmadi') || "Bugün için seçilebilir saat kalmamıştır. Lütfen başka bir gün seçiniz."}
                          </div>
                        );
                      }
                      return guncelSaatler.map((saat) => (
                        <Button
                          key={saat}
                          variant={secilenSaat === saat ? "default" : "outline"}
                          onClick={() => setSecilenSaat(saat)}
                          className={`rounded-xl font-bold transition-all ${
                            secilenSaat === saat 
                            ? "bg-primary text-primary-foreground shadow-md" 
                            : "border-border text-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/50"
                          }`}
                        >
                          <Clock size={14} className="mr-1 opacity-70" /> {saat}
                        </Button>
                      ));
                    })()}
                  </div>
                )}
              </div>
            </div>
          </Card>
        )}
        {secilenPoliklinik && secilenDoktor && secilenTarih && secilenSaat && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 mt-8 space-y-6">
            <div className="bg-card p-6 md:p-8 rounded-[2.5rem] border border-border shadow-sm">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1 mb-4 flex items-center gap-2">
                <FileText size={16} className="text-primary"/>
                {t('sikayetTahlilBaslik') || "Şikayetleriniz & Tahlil Sonuçları (Opsiyonel)"}
              </label>
              <div className="flex flex-col md:flex-row gap-6">
                <label className="flex flex-col items-center justify-center md:w-1/3 h-32 border-2 border-dashed border-primary/30 rounded-2xl cursor-pointer bg-primary/5 hover:bg-primary/10 transition-colors group relative overflow-hidden shrink-0">
                  <div className="flex flex-col items-center justify-center p-4 text-center relative z-10">
                    <UploadCloud className="w-8 h-8 text-primary mb-2 group-hover:scale-110 transition-transform" />
                    <p className="text-[11px] font-bold text-foreground line-clamp-1 px-2">
                      {tahlilDosyasi ? tahlilDosyasi.name : (t('tahlilPdfYukle') || "Tahlil PDF Yükle")}
                    </p>
                  </div>
                  <input type="file" className="hidden" accept="application/pdf" onChange={(e) => setTahlilDosyasi(e.target.files?.[0] || null)} />
                </label>
                <textarea
                  value={hastaNotu}
                  onChange={(e) => setHastaNotu(e.target.value)}
                  placeholder={t('sikayetPlaceholder') || "Şikayetlerinizi buraya yazabilirsiniz..."}
                  className="w-full h-32 rounded-2xl border-2 border-border bg-background p-4 text-sm focus:border-primary focus:ring-4 ring-primary/10 outline-none transition-all resize-none text-foreground font-medium"
                ></textarea>
              </div>
            </div>
            <div className="flex justify-end">
              <Button 
                onClick={handleRandevuOnayla} 
                disabled={isSubmitting}
                className="h-16 px-10 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-lg shadow-xl shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all hover:-translate-y-1 gap-3"
              >
                {isSubmitting ? (t('onaylaniyor') || "Onaylanıyor...") : <><CheckCircle2 size={24} /> {t('randevuyuOnayla') || "Randevuyu Onayla"}</>}
              </Button>
            </div>
          </div>
        )}
      </>
    )}
  </div>
)}


<div className="mt-12 transition-all duration-500">
  
  {aktifAdim === "konum" && (
    <div className="mt-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
      <HospitalMap /> 
    </div>
  )}
</div>

{aktifAdim === "asistan" && (
  <Card className="rounded-[2.5rem] border-border bg-card shadow-lg flex flex-col h-[550px] overflow-hidden animate-in fade-in zoom-in-95 duration-500">
    
    {/* Header */}
    <div className="bg-indigo-500/10 p-5 flex items-center gap-3 border-b border-indigo-500/20">
      <div className="bg-indigo-500 text-white p-2.5 rounded-2xl shadow-md">
        <Bot size={24} />
      </div>
      <div>
        <h3 className="font-black text-foreground text-lg">{t('akilliAsistanBaslik') || "Akıllı Asistan"}</h3>
      </div>
    </div>

    {/* Messages Area */}
    <div className="flex-1 p-6 overflow-y-auto bg-muted/30 space-y-4 scrollbar-thin">
      {asistanMessages.map((msg, idx) => (
        <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
          <div className={`max-w-[80%] p-4 rounded-3xl text-sm shadow-sm ${
            msg.role === "user" 
            ? "bg-indigo-500 text-white rounded-br-sm rtl:rounded-br-none rtl:rounded-bl-sm" 
            : "bg-background border border-border text-foreground rounded-bl-sm rtl:rounded-bl-none rtl:rounded-br-sm"
          }`}>
            
            <div className="leading-relaxed whitespace-pre-wrap font-medium">
              {msg.role === "assistant" ? (
                 msg.suggestedClinic 
                   ? (t('asistanYonlendirmeMsg').replace('{{clinic}}', msg.suggestedClinic) || `Anladığım kadarıyla şikayetiniz için ${msg.suggestedClinic} bölümü uygun görünüyor.`)
                   : msg.content.split('[')[0] 
              ) : (
                msg.content
              )}
            </div>

            {msg.role === "assistant" && (
              <div className="flex flex-wrap gap-2 mt-3">
                {msg.urgency === "Yüksek" && (
                  <div className="w-full bg-red-600/10 border border-red-600/20 p-3 rounded-2xl flex items-center gap-3 animate-pulse my-1">
                    <div className="bg-red-600 p-2 rounded-full text-white shadow-lg">
                      <History size={14} className="rotate-180" /> 
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-red-700 uppercase tracking-tighter">{t('acilDurumTespiti') || "ACİL DURUM TESPİTİ"}</p>
                      <p className="text-[11px] font-bold text-red-600 leading-tight">{t('acilDurumUyari') || "Belirtileriniz kritik. Lütfen vakit kaybetmeden muayene olunuz!"}</p>
                    </div>
                  </div>
                )}

                {/* Tahlil Önerisi Kartı */}
                {msg.content.match(/\[TAHLIL_ONERISI: (.*?)\]/) && (
                  <div className="w-full p-3 bg-blue-500/5 border border-blue-500/20 rounded-2xl flex items-start gap-3 mt-1 shadow-sm border-l-4 border-l-blue-500 rtl:border-l-0 rtl:border-r-4 rtl:border-r-blue-500">
                    <div className="bg-blue-500/10 p-2 rounded-lg text-blue-600">
                      <FileText size={16} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-1">{t('aiAnalizTahlilOnerisi') || "AI ANALİZ: Önerilen Tahliller"}</p>
                      <p className="text-[11px] text-blue-900 font-bold leading-tight">
                        {msg.content.match(/\[TAHLIL_ONERISI: (.*?)\]/)?.[1]}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {msg.suggestedClinic && (
              <div className="mt-4 pt-4 border-t border-border/50">
                <div className="flex items-center gap-2 mb-2">
                   <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                   <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">{t('yonlendirmePaneliEtiketi') || "Yönlendirme Paneli"}:</p>
                </div>
                <Button 
                  onClick={() => {
                    setSecilenPoliklinik(msg.suggestedClinic); 
                    setAktifAdim("poliklinik");
                    setSecilenDoktor(null);
                  }}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl h-12 shadow-xl hover:shadow-emerald-500/20 transition-all active:scale-95"
                >
                  {t('bolumunuSecButon').replace('{{clinic}}', msg.suggestedClinic) || `${msg.suggestedClinic} Bölümünü Seç`}
                </Button>
              </div>
            )}
          </div>
        </div>
      ))}
      
      {isAsistanLoading && (
        <div className="flex justify-start animate-in fade-in duration-300">
          <div className="bg-background border border-border p-4 rounded-3xl rounded-bl-sm rtl:rounded-bl-none rtl:rounded-br-sm flex items-center gap-3 text-muted-foreground text-sm shadow-sm">
            <Loader2 size={18} className="animate-spin text-indigo-500" /> 
            <span className="font-bold italic text-indigo-600">{t('zekaAnalizEdiyor') || "Zeka analiz ediyor..."}</span>
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </div>

    <div className="p-4 bg-background border-t border-border">
      <div className="relative flex items-center">
        <input
          type="text"
          placeholder={t('asistanInputPlaceholder') || "Örn: İki gündür başım çok ağrıyor..."}
          className="w-full h-14 pl-6 pr-14 rtl:pr-6 rtl:pl-14 text-sm bg-muted border border-transparent rounded-full focus:outline-none focus:border-indigo-500/50 focus:bg-background transition-all"
          value={asistanInput}
          onChange={(e) => setAsistanInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAsistanSend()}
        />
      </div>
    </div>
    
  </Card>
)}
    </div>
  );
}
