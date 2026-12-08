import { unstable_rethrow } from "next/navigation";
import { TopNavbarClient } from "@/components/top-navbar-client";
import { getCurrentReportUser } from "@/utils/supabase/server";

export async function TopNavbar() {
  let user = null;
  try {
    user = await getCurrentReportUser();
  } catch (error) {
    unstable_rethrow(error);
    console.error("TopNavbar: Failed to fetch user session from Supabase", error);
  }

  const siteTitle = process.env.NEXT_PUBLIC_SITE_TITLE?.trim() || "The LOL Report";

  return <TopNavbarClient signedIn={Boolean(user)} siteTitle={siteTitle} />;
}
