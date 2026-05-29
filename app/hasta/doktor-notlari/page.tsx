"use client";

import { useLanguage } from "@/context/LanguageContext";
import { History,FileText, Download, Eye, Calendar, User, Stethoscope, Loader2, ArrowLeft } from "lucide-react";
import { useState, useEffect } from "react";
import jsPDF from "jspdf";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function DoktorNotlariPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const [belgeler, setBelgeler] = useState<any[]>([]);
  const [hastaAdi, setHastaAdi] = useState("");
  const [yukleniyor, setYukleniyor] = useState(true);
  
  // (احتفظت بهذه الحالات في حال أردت استخدام مودال العرض مستقبلاً كما في الصفحة السابقة)
  const [seciliRandevu, setSeciliRandevu] = useState<any>(null);
  const [gosterilenNot, setGosterilenNot] = useState("");
  const [ceviriYukleniyor, setCeviriYukleniyor] = useState(false);

  useEffect(() => {
    const verileriGetir = async () => {
      try {
        const userString = localStorage.getItem("user");
        if (!userString) {
          setYukleniyor(false);
          return;
        }
        
        const user = JSON.parse(userString);
        setHastaAdi(user.name || "Hasta");

        const res = await fetch(`/api/hasta-randevulari?patient_id=${user.id}`);
        
        if (!res.ok) throw new Error("Veri çekme hatası");
        
        const data = await res.json();

        const notluRandevular = data.filter((randevu: any) => 
          randevu.doktor_notu && randevu.doktor_notu.trim() !== ""
        );

        setBelgeler(notluRandevular);
      } catch (error) {
        console.error("Belgeler yüklenirken hata:", error);
      } finally {
        setYukleniyor(false);
      }
    };

    verileriGetir();
  }, []);

  const pdfIndir = (belge: any, islem: 'indir' | 'goruntule') => {
    if (!belge) return; 

    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });

    const cleanText = (text: string) => {
        if (!text) return "";
        return text
            .replace(/\*\*/g, '') 
            .replace(/Doktor Adi\/Soyadi:.*/gi, '') 
            .replace(/Tarih:.*/gi, '') 
            .replace(/Imza:.*/gi, '') 
            .replace(/ğ/g, 'g').replace(/Ğ/g, 'G')
            .replace(/ü/g, 'u').replace(/Ü/g, 'U')
            .replace(/ş/g, 's').replace(/Ş/g, 'S')
            .replace(/ı/g, 'i').replace(/İ/g, 'I')
            .replace(/ö/g, 'o').replace(/Ö/g, 'O')
            .replace(/ç/g, 'c').replace(/Ç/g, 'C') 
            .trim(); 
    };

    // 1. Header
    doc.setFillColor(45, 55, 72); 
    doc.rect(0, 0, 210, 50, 'F'); 
    doc.setDrawColor(212, 175, 55); 
    doc.setLineWidth(1.5);
    doc.line(0, 50, 210, 50);

    // 2. Başlık
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.text("AI-HEALTH CONNECT", 20, 25);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("AKILLI HASTANE YONETIM SISTEMI | TIBBI RAPOR", 20, 35);

    // 3. Hasta Bilgileri
    doc.setFillColor(245, 247, 250);
    doc.roundedRect(15, 60, 180, 30, 3, 3, 'F');
    doc.setTextColor(45, 55, 72);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("HASTA VE RANDEVU BILGILERI", 20, 70);
    if (belge.urgency === 'Yüksek') {
      doc.setTextColor(220, 38, 38); // تغيير لون الخط إلى الأحمر
    doc.setFont("helvetica", "bold");
    doc.text("DURUM: ACIL VAKA", 145, 77); // طباعتها على يمين البطاقة
    
    // إعادة اللون والخط الطبيعي لباقي التقرير حتى لا يتأثر
    doc.setTextColor(45, 55, 72);
    doc.setFont("helvetica", "normal");
    }
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Doktor: Dr. ${cleanText(belge.doktor || "")}`, 25, 78);
    doc.text(`Poliklinik: ${cleanText(belge.poliklinik || "")}`, 25, 85);
    doc.text(`Tarih: ${belge.tarih || "-"} || Saat: ${belge.saat || "-"}`, 120, 85);

    // 4. Muayene Sonucu
    doc.setTextColor(26, 32, 44);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("MUAYENE SONUCU VE DEGERLENDIRME", 20, 110);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(20, 113, 190, 113);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(50, 50, 50);
    

    const originalText = belge.doktor_notu || "Rapor bulunmamaktadir.";
    const cleanedText = cleanText(originalText);
    
    doc.text(cleanedText, 20, 125, { 
        maxWidth: 170, 
        lineHeightFactor: 1.5 
    });

    // 5. Footer
    const footerY = 260;
    doc.setDrawColor(226, 232, 240);
    doc.line(20, footerY - 5, 190, footerY - 5);
    doc.setTextColor(45, 55, 72);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(`Dr. ${cleanText(belge.doktor || "")}`, 150, footerY + 8);

    doc.setFont("times", "italic"); 
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text("Elektronik Imza", 153, footerY + 13);
    doc.setFont("courier", "normal");
    doc.setFontSize(6);
    doc.text(`ID: ${Math.random().toString(36).substring(7).toUpperCase()}`, 155, footerY + 17);
    doc.setTextColor(160, 174, 192);
    doc.text(`Dokuman No: ${Math.floor(Math.random() * 1000000)}`, 90, 285);

    // 6. İşlem
    const hastaAdiDosya = belge.hasta ? cleanText(belge.hasta) : "Hasta";
    const fileName = `${hastaAdiDosya}_Tibbi_Rapor_${belge.tarih || ""}.pdf`;

    if (islem === 'indir') {
        doc.save(fileName);
    } else if (islem === 'goruntule') {
        const pdfBlob = doc.output('blob');
        const pdfUrl = URL.createObjectURL(pdfBlob);
        window.open(pdfUrl, '_blank');
    }
  };

  // --- واجهة التحميل المنسقة ---
  if (yukleniyor) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4 animate-in fade-in duration-500 text-center">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-4 shadow-inner">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
        <h3 className="text-xl font-black text-foreground">
          {t('yukleniyor') || "Belgeleriniz Yükleniyor..."}
        </h3>
        <p className="text-muted-foreground font-medium text-sm">Lütfen kısa bir süre bekleyin.</p>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-32">
      <div className="relative flex flex-col items-center justify-center mb-10 mt-2">      
        <div className="absolute left-0 top-0 md:top-1/2 md:-translate-y-1/2 rtl:left-auto rtl:right-0">
          <Button 
              variant="ghost" 
              className="rounded-xl hover:bg-muted text-muted-foreground h-12 w-12 p-0"
              onClick={() => {
                router.push("/hasta/hasta-sayfasi");
              }}
            >
              <ArrowLeft size={24} className="rtl:rotate-180" />
            </Button>
        </div>
        <div className="flex flex-row items-center gap-2 text-center px-12 mt-8 md:mt-0">
          <div className="w-10 h-10 rounded-[1rem] bg-primary/10 text-primary flex items-center justify-center mb-1 shadow-sm">
            <FileText size={20} />
          </div>
          <h1 className="text-xl md:text-2xl font-black text-primary tracking-tight">
            {t('doktorNotlariBaslik') || "Doktor Notları ve Belgelerim"}
          </h1>
        </div>
        <p className="text-muted-foreground font-medium text-xs md:text-sm max-w-[250px] md:max-w-none text-center">
          {t('doktorNotlariAciklama') || "Doktorlarınız tarafından sizin için oluşturulan tıbbi notlar, raporlar ve PDF belgeleri."}
        </p>
      </div>      
      
      {belgeler.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {belgeler.map((belge) => (
            <div 
              key={belge.id} 
              className="group relative bg-card border border-border rounded-[2.5rem] p-6 md:p-8 shadow-md hover:shadow-xl transition-all duration-300 flex flex-col h-full overflow-hidden"
            >
              {/* شريط علوي ملون خفيف يعطي طابعاً أنيقاً للبطاقة */}
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary/50 to-primary/10"></div>
              
              {/* أيقونة واسم الملف */}
              <div className="flex items-start gap-5 mb-6">
                <div className="relative w-14 h-14 rounded-[1.2rem] bg-red-500/10 text-red-500 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300 shadow-sm">
                  <FileText size={28} />
                  <span className="absolute -bottom-2 -right-2 text-[9px] font-black bg-background border border-border px-1.5 py-0.5 rounded-md text-foreground shadow-sm uppercase tracking-wider">PDF</span>
                </div>
                <div className="flex-1 pt-1">
                  <h3 className="text-base md:text-lg font-black text-foreground leading-tight group-hover:text-primary transition-colors">
                    {t(belge.poliklinik) || belge.poliklinik} {t('muayeneRaporu') || "Raporu"}
                  </h3>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-2">
                    <Calendar size={12} className="text-primary/70" />
                    {belge.tarih}
                  </div>
                </div>
              </div>

              {/* معلومات الطبيب والعيادة (مصممة على شكل صندوق داخلي أنيق) */}
              <div className="bg-muted/40 border border-border/50 rounded-[1.5rem] p-4 mb-8 mt-auto space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <User size={18} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-0.5">
                      {t('tabloDoktor') || "Uzman Doktor"}
                    </p>
                    <p className="font-bold text-sm text-foreground">Dr. {belge.doktor}</p>
                  </div>
                </div>
                <div className="h-px w-full bg-border/50"></div>
                <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
                  <Stethoscope size={14} className="text-primary/70" />
                  {t(belge.poliklinik) || belge.poliklinik}
                </div>
              </div>

              {/* أزرار الإجراءات */}
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => pdfIndir(belge, 'goruntule')}
                  className="flex-1 flex items-center justify-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 h-11 rounded-xl text-xs font-black uppercase tracking-wider transition-all active:scale-95 shadow-md"
                >
                  <Eye size={16} />
                  {t('goruntule') || "Görüntüle"}
                </button>
                
                <button 
                  onClick={() => pdfIndir(belge, 'indir')}
                  className="w-11 h-11 flex items-center justify-center bg-muted text-muted-foreground hover:bg-primary hover:text-primary-foreground rounded-xl transition-all active:scale-95 border border-border hover:border-primary shadow-sm"
                  title={t('indir') || "İndir"}
                >
                  <Download size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* --- واجهة عدم وجود ملفات --- */
        <div className="flex flex-col items-center justify-center py-20 md:py-32 px-4 text-center bg-card border border-dashed border-border/80 rounded-[2.5rem] shadow-sm">
          <div className="w-24 h-24 bg-muted/50 rounded-full flex items-center justify-center mb-6">
            <FileText size={40} className="text-muted-foreground opacity-40" />
          </div>
          <h3 className="text-xl md:text-2xl font-black text-foreground mb-3">
            {t('henuzNotYok') || "Henüz Bir Belge Bulunmuyor"}
          </h3>
          <p className="text-muted-foreground font-medium text-sm max-w-md mx-auto leading-relaxed">
            {t('henuzNotYokAciklama') || "Doktorunuz muayene sonrası sizin için bir not veya reçete oluşturduğunda, PDF formatında burada listelenecektir."}
          </p>
        </div>
      )}
    </div>
  );
}