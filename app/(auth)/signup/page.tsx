import { redirect } from "next/navigation";
import SignInPage from "@/components/ui/sign-in-flow-1";
import { getUser } from "@/lib/firebase/auth";

export const metadata = { title: "Sign up — LangSpace" };

export default async function SignupPage() {
  if (await getUser()) redirect("/");

  return <SignInPage mode="signup" />;
}
