import { redirect } from "next/navigation";
import SignInPage from "@/components/ui/sign-in-flow-1";
import { getUser } from "@/lib/firebase/auth";

export const metadata = { title: "Sign in — LangSpace" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  if (await getUser()) redirect("/");

  const { reset } = await searchParams;
  return <SignInPage mode="login" passwordResetComplete={reset === "1"} />;
}
