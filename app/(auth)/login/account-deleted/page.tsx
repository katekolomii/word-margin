import Link from "next/link";

export const metadata = { title: "Account deleted — LangSpace" };

/** Where account deletion ends. Under /login so signed-out visitors can open it. */
export default function AccountDeletedPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-bg px-6 text-center">
      <h1 className="font-serif text-[36px] leading-[1.1] tracking-[-.02em] text-text sm:text-[52px]">
        Your account is <em className="italic text-rose">deleted.</em>
      </h1>
      <p className="mt-4 max-w-[440px] text-[15px] leading-[1.6] text-text2">
        Your sign-in and saved data have been removed, and you are signed out.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3 text-[13px]">
        <Link
          href="/signup"
          className="rounded-[10px] bg-violet px-4 py-[10px] font-medium text-white transition-opacity duration-150 hover:opacity-90"
        >
          Create a new account
        </Link>
        <Link
          href="/login"
          className="rounded-[10px] border-[.5px] border-border px-4 py-[10px] text-text2 transition-colors duration-150 hover:text-text"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}
