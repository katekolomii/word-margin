import ComingSoon from "../_components/ComingSoon";
import { APP_NAME } from "@/lib/brand";

export const metadata = { title: "Company" };

export default function CompanyPage() {
  return (
    <ComingSoon
      title="Company"
      blurb={`Our mission, values, and what we're working toward at ${APP_NAME} — coming soon.`}
    />
  );
}
