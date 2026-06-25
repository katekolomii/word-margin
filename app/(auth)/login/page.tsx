import SignInPage from "@/components/ui/sign-in-flow-1";

export const metadata = { title: "Sign in — LangSpace" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  const { reset } = await searchParams;
  return <SignInPage mode="login" passwordResetComplete={reset === "1"} />;
}
