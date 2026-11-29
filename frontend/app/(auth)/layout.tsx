import GuestRoute from "@/features/auth/components/GuestRoute";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <GuestRoute>
      <section className="flex min-h-screen w-full items-center justify-center">
        {children}
      </section>
    </GuestRoute>
  );
}
