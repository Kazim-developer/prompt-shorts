import ProtectedRoute from "@/features/auth/components/ProtectedRoute";
import MySupportTickets from "@/features/support/components/MySupportTickets";

export default function SupportPage() {
  return (
    <ProtectedRoute>
      <main className="min-h-[70vh] px-5 py-12">
        <MySupportTickets />
      </main>
    </ProtectedRoute>
  );
}
