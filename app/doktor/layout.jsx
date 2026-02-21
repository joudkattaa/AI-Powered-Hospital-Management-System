import Sidebar from "@/components/Sidebar"; 

export default function DoctorLayout({ children }) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 overflow-y-auto h-screen p-4 md:p-8">
        {children}
      </main>
    </div>
  );
}