import ComingSoon from "../_components/ComingSoon";
import { APP_NAME } from "@/lib/brand";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <ComingSoon
      title="Contact"
      blurb={`Ways to reach the ${APP_NAME} team — coming soon.`}
    />
  );
}
