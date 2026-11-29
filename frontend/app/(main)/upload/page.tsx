import ProtectedRoute from "@/features/auth/components/ProtectedRoute";

export default function UploadPage() {
  return (
    <ProtectedRoute>
      <main className="flex min-h-screen items-center justify-center">
        <h1 className="text-2xl font-semibold">Upload your video</h1>
      </main>
    </ProtectedRoute>
  );
}
