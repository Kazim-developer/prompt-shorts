import { Suspense } from "react";

import AdminRoute from "@/features/auth/components/AdminRoute";
import AdminSupportTicketDetail from "@/features/support/components/AdminSupportTicketDetail";

type Props = {
  params: Promise<{
    ticketId: string;
  }>;
};

async function AdminSupportTicketPageContent({ params }: Props) {
  const { ticketId } = await params;

  return (
    <AdminRoute>
      <main className="min-h-[70vh] px-5 py-12">
        <AdminSupportTicketDetail ticketId={ticketId} />
      </main>
    </AdminRoute>
  );
}

export default function AdminSupportTicketPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <main className="min-h-[70vh] px-5 py-12">
          <div className="mx-auto max-w-4xl rounded-xl border border-gray-200 p-6 text-sm text-gray-500">
            Loading support ticket...
          </div>
        </main>
      }
    >
      <AdminSupportTicketPageContent params={params} />
    </Suspense>
  );
}
