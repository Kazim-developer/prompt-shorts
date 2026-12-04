import AdminRoute from "@/features/auth/components/AdminRoute";
import AdminSupportTickets from "@/features/support/components/AdminSupportTickets";

export default function AdminSupportPage() {
  return (
    <AdminRoute>
      <main className="min-h-[70vh] px-5 py-12">
        <AdminSupportTickets />
      </main>
    </AdminRoute>
  );
}
