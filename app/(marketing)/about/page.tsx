import ComingSoon from "../_components/ComingSoon";
import { APP_NAME } from "@/lib/brand";

export const metadata = { title: "About us" };

export default function AboutPage() {
  return (
    <ComingSoon
      title="About us"
      blurb={`The story behind ${APP_NAME} and the people building your personal language-learning space — coming soon.`}
    />
  );
}
