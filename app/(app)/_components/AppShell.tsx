import BottomNav from "./BottomNav";
import { getStats } from "@/lib/dashboard";

export default async function AppShell({
  children,
  userName,
  userLevel,
}: Readonly<{
  children: React.ReactNode;
  userName: string;
  userLevel: string;
}>) {
  const stats = await getStats();
  return (
    <>
      <div className="relative z-[1] min-h-screen pb-(--nav-clearance)">{children}</div>
      <BottomNav userName={userName} userLevel={userLevel} wordsBadge={stats.wordsSaved} />
    </>
  );
}
