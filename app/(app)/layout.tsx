import AppShell from "./_components/AppShell";
import { getProfile } from "@/lib/profile";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const profile = await getProfile();
  return (
    <AppShell userName={profile.name} userLevel={profile.level}>
      {children}
    </AppShell>
  );
}
