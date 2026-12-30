import { ButtonLink } from "@/components/skills/Button";
import { AuthPage, NotebookPage } from "@/components/ui/AuthPage";

export const metadata = { title: "Account deleted" };

/** Where account deletion ends. Under /login so signed-out visitors can open it. */
export default function AccountDeletedPage() {
  return (
    <AuthPage>
      <NotebookPage
        title="Your account is deleted"
        intro="Your sign-in and saved data have been removed, and you are signed out."
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/signup">Create a new account</ButtonLink>
          <ButtonLink href="/login" variant="outline">
            Sign in
          </ButtonLink>
        </div>
      </NotebookPage>
    </AuthPage>
  );
}
