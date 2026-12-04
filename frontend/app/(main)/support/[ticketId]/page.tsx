import { Suspense } from "react";

import ProtectedRoute from "@/features/auth/components/ProtectedRoute";
import SupportTicketDetail from "@/features/support/components/SupportTicketDetail";

type Props = {
  params: Promise<{
    ticketId: string;
  }>;
};

async function SupportTicketPageContent({ params }: Props) {
  const { ticketId } = await params;

  return (
    <ProtectedRoute>
      <main className="min-h-[70vh] px-5 py-12">
        <SupportTicketDetail ticketId={ticketId} />
      </main>
    </ProtectedRoute>
  );
}

export default function SupportTicketPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <main className="min-h-[70vh] py-12">
          <div className="center-section rounded-xl border border-gray-200 p-6 text-sm text-gray-500">
            Loading support ticket...
          </div>
        </main>
      }
    >
      <SupportTicketPageContent params={params} />
    </Suspense>
  );
}
