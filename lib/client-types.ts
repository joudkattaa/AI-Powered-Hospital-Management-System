// Response/display types only. Authentication remains server verified.
export interface BrowserUser {
  id: number | string;
  name: string;
  role: string;
  email?: string;
  tc_no?: string;
  city?: string;
  hospital?: string;
  brans?: string;
}

export interface DoctorAppointment {
  id: number;
  tarih: string;
  saat: string;
  durum: string;
  hasta: string;
  yas: number;
  urgency: string;
  status?: string;
  notes?: string | null;
  doktor_notu?: string | null;
  ai_ozet?: string | null;
  muayeneNotu?: string;
  poliklinik?: string;
}

export interface PatientAppointment {
  id: number;
  doctor_id: number;
  tarih: string;
  saat: string;
  durum: string;
  doktor: string;
  hastane: string;
  poliklinik: string;
  urgency: string;
  not?: string | null;
  doktor_notu?: string | null;
  hasta?: string;
}

export interface Doctor {
  id: number;
  name: string;
  tc_no: string;
  email: string;
  brans: string;
  city: string;
  hospital?: string | null;
  status: string;
}

export interface AvailableDoctor {
  id: number;
  isim: string;
  poliklinik: string;
  sehir: string;
  hospital: string;
}

export interface Hospital {
  id: number;
  name: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  distance: string;
}

export interface Notification {
  id: number;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  link?: string | null;
}

export interface AssistantMessage {
  role: 'assistant' | 'user';
  content: string;
  suggestedClinic?: string;
  urgency?: string;
}
