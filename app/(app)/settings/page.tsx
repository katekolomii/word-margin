import { getUser } from "@/lib/firebase/auth";
import { getProfile } from "@/lib/profile";
import { normalizeLevel } from "@/lib/data/topics";
import DeleteAccountForm from "./DeleteAccountForm";
import NameForm from "./NameForm";
import SettingsForm from "./SettingsForm";

export const metadata = { title: "Settings — LangSpace" };

export default async function SettingsPage() {
  const [profile, user] = await Promise.all([getProfile(), getUser()]);
  const level = normalizeLevel(profile.level);

  return (
    <main className="mx-auto w-full max-w-[640px] px-6 py-[40px] pb-[132px] md:px-[48px]">
      <div className="mb-[5px] text-[11px] uppercase tracking-[.14em] text-text3">
        Settings
      </div>
      <h1 className="mb-8 font-serif text-[36px] font-normal leading-[1.15] text-text">
        Your <em className="italic text-rose">profile.</em>
      </h1>

      <div className="rounded-[16px] border-[.5px] border-border bg-bg2 p-6 shadow-card">
        <div className="mb-5 flex items-center gap-[10px] border-b-[.5px] border-border2 pb-5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-violet text-[15px] font-bold text-white">
            {profile.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[14px] text-text">{profile.name}</div>
            <div className="text-[11px] text-text3">{level} learner</div>
          </div>
        </div>
        <div className="mb-5 border-b-[.5px] border-border2 pb-5">
          <NameForm initialName={profile.name} />
        </div>
        <SettingsForm initialLevel={level} />
      </div>

      <DeleteAccountForm email={user?.email ?? null} />
    </main>
  );
}
