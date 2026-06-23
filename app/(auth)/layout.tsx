import { isFirebaseEmulator } from "@/lib/firebase/admin";

export default async function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const emulator = isFirebaseEmulator();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6">
      {emulator && (
        <div className="rounded-[10px] border-[.5px] border-border2 bg-violet-dim px-4 py-2 text-center text-[11px] text-violet">
          Local Firebase emulators — accounts are stored on your machine only.
        </div>
      )}
      {children}
    </div>
  );
}
