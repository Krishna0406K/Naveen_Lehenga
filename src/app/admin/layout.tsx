import { AdminProvider } from "@/context/AdminContext";
import AdminAuthGuard from "./AdminAuthGuard";

export const metadata = {
  title: "Admin Panel - Naveen",
  description: "Ecommerce admin dashboard",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminProvider>
      <AdminAuthGuard>
        {children}
      </AdminAuthGuard>
    </AdminProvider>
  );
}
