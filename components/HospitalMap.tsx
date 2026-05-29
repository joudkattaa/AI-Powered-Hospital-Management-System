"use client";
import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import Link from 'next/link';
import 'leaflet/dist/leaflet.css';
import { useRouter } from 'next/navigation';
import { Navigation, MapPin } from 'lucide-react';
import { useLanguage } from "@/context/LanguageContext"; 

// 1. استخدام bg-primary للنبض بدلاً من اللون الثابت
const userIcon = typeof window !== 'undefined' ? new L.DivIcon({
  html: `
    <div class="relative group">
      <div class="absolute -inset-2 rounded-full bg-primary opacity-70 animate-ping"></div>
      <div class="absolute -inset-2 rounded-full bg-primary opacity-20 blur-sm"></div>
      
      <img 
        src="https://img.icons8.com/?size=100&id=13800&format=png&color=000000" 
        alt="You" 
        class="relative h-10 w-10 drop-shadow-xl transform transition-transform group-hover:scale-110 group-hover:-translate-y-1"
      />
    </div>
  `,
  className: '', 
  iconSize: [40, 40], 
  iconAnchor: [20, 40], 
}) : null;

// 2. ربط لون أيقونة المستشفى بالـ CSS Variable تبعك
const hospitalIcon = typeof window !== 'undefined' ? new L.DivIcon({
  html: `<div class="p-2 rounded-lg shadow-lg border-2 border-background hover:scale-110 transition-transform" style="background-color: var(--primary)"><svg viewBox="0 0 24 24" width="18" height="18" stroke="white" fill="none" stroke-width="2"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a4 4 0 0 0 0-8z"></path><path d="M12 7v5"></path><path d="M10 9h4"></path></svg></div>`,
  className: '',
  iconSize: [35, 35],
}) : null;

const blueIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [20, 30],      
    iconAnchor: [12, 41],    
    popupAnchor: [1, -34],   
    shadowSize: [40, 30]     
});

const redIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [20, 30],      
    iconAnchor: [10, 30],    
    popupAnchor: [1, -34],
    shadowSize: [30, 30] 
});

export default function HospitalMap() {
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const { t } = useLanguage();

  useEffect(() => {
    const cachedHospitals = localStorage.getItem("yakinHastaneler");
    const cachedPosition = localStorage.getItem("userLocation");

    if (cachedHospitals && cachedPosition) {
      setPosition(JSON.parse(cachedPosition));
      setHospitals(JSON.parse(cachedHospitals));
      setLoading(false);
    } else {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            const currentPos: [number, number] = [latitude, longitude];
            
            setPosition(currentPos);
            localStorage.setItem("userLocation", JSON.stringify(currentPos));
            
            fetch(`/api/hospitals/nearby?lat=${latitude}&lng=${longitude}`)
              .then(res => res.json())
              .then(data => {
                setHospitals(data);
                localStorage.setItem("yakinHastaneler", JSON.stringify(data));
                setLoading(false);
              })
              .catch(err => {
                console.error("API Hatası:", err);
                setLoading(false);
              });
          },
          (error) => {
            console.error("Konum alınamadı:", error);
            setLoading(false);
          }
        );
      } else {
        setLoading(false); 
      }
    }
  }, []);
  
  // شاشة التحميل متوافقة مع الوضع الليلي
  if (loading) return (
    <div className="h-[550px] flex flex-col items-center justify-center bg-card rounded-[2rem] border-2 border-dashed border-border">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
      <p className="text-muted-foreground font-bold">{t('konumAraniyor') || "Konumunuz ve Yakındaki Hastaneler Aranıyor..."}</p>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Harita */}
      <div className="lg:col-span-2 h-[550px] rounded-[2rem] overflow-hidden border-4 border-card shadow-xl relative z-10">
        {position && (
          <MapContainer center={position} zoom={13} style={{ height: '100%', width: '100%' }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Marker position={position} icon={redIcon} />
            {/* الدائرة بلون التركواز #5acad0 */}
            <Circle center={position} radius={2500} pathOptions={{ color: '#5acad0', fillOpacity: 0.1 }} /> 

            {hospitals.map((hospital) => (
              <Marker 
                key={hospital.id} 
                position={[hospital.latitude, hospital.longitude]} 
                icon={blueIcon}
              >
                <Popup className="dark:bg-card dark:text-foreground">
                  <div className="p-2 text-center flex flex-col items-center min-w-[150px]">
                    <strong className="block mb-3 text-foreground text-sm">{hospital.name}</strong>
                    <Link 
                      href={`/hasta/randevu-al?hospitalName=${encodeURIComponent(hospital.name)}`}
                      className="w-full inline-block px-4 py-2 bg-primary text-primary-foreground rounded-xl text-xs font-bold hover:bg-primary/90 transition-colors shadow-md no-underline text-center active:scale-95"
                    >
                      {t('randevuAlButon') || "Randevu Al"}
                    </Link>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </div>

      {/* Yan Menü (Sidebar) - متوافقة تماماً مع الألوان الداكنة والفاتحة وشريط التمرير المخصص */}
      <div className="h-[550px] overflow-y-auto space-y-4 p-6 md:p-8 rounded-[2rem] border border-border bg-card shadow-sm animate-in fade-in duration-500 custom-scrollbar">
        <h4 className="font-black text-xl mb-4 flex items-center text-primary">
          <Navigation size={22} className="mr-2 rtl:ml-2 rtl:mr-0" /> 
          {t('enYakinlarBaslik') || "En Yakınlar"}
        </h4>
        
        {hospitals.length > 0 ? (
          hospitals.map((h) => (
            <div key={h.id} className="p-4 rounded-2xl border border-border bg-background hover:border-primary/50 hover:shadow-md transition-all group">
              <div className="flex justify-between items-start mb-2">
                <h5 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors leading-tight pr-2">{h.name}</h5>
                {/* استخدام primary/10 للون الخلفية الشفاف و primary للخط */}
                <span className="text-[10px] font-black bg-primary/10 text-primary px-2 py-1 rounded-full shrink-0 shadow-sm">
                  {parseFloat(h.distance).toFixed(1)} km
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground mb-4 line-clamp-2 italic">{h.address}</p>
              
              <Link 
                href={`/hasta/randevu-al?hospitalName=${encodeURIComponent(h.name)}`}
                className="w-full block text-center py-2.5 bg-primary text-primary-foreground rounded-xl text-xs font-bold hover:bg-primary/90 shadow-md hover:shadow-lg transition-all active:scale-95"
              >
                {t('randevuAlButon') || "Randevu Al"}
              </Link>
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center h-full opacity-50">
            <MapPin size={48} className="mb-4 text-muted-foreground" />
            <p className="text-center text-muted-foreground font-medium text-sm">{t('hastaneBulunamadi') || "Yakınlarda hastane bulunamadı."}</p>
          </div>
        )}
      </div>
    </div>
  );
}