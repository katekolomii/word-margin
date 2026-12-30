import { isFirebaseEmulator } from "@/lib/firebase/admin";

export default async function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const emulator = isFirebaseEmulator();
  // Each auth page owns its own full-screen layout (see
  // components/ui/AuthPage.tsx). The layout only floats the emulator banner on top.
  return (
    <>
      {emulator && (
        <div className="fixed inset-x-0 top-0 z-50 flex justify-center px-6 pt-3">
          <div className="rounded-[10px] border-[.5px] border-border2 bg-violet-dim px-4 py-2 text-center text-xs text-violet">
            Local Firebase emulators — accounts are stored on your machine only.
          </div>
        </div>
      )}
      {children}
    </>
  );
}
