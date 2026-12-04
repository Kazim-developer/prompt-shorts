import ProtectedRoute from "@/features/auth/components/ProtectedRoute";
import CreateSupportTicketForm from "@/features/support/components/CreateSupportTicketForm";

export default function NewSupportTicketPage() {
  return (
    <ProtectedRoute>
      <main className="min-h-[70vh] px-5 py-12">
        <CreateSupportTicketForm />
      </main>
    </ProtectedRoute>
  );
}
