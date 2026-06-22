import BottomNav from "./BottomNav";

export default function AppShell({
  children,
  userName,
  userLevel,
}: Readonly<{
  children: React.ReactNode;
  userName: string;
  userLevel: string;
}>) {
  return (
    <>
      <div className="relative z-[1] min-h-screen pb-28">{children}</div>
      <BottomNav userName={userName} userLevel={userLevel} />
    </>
  );
}
