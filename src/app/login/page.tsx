import { LoginPage } from "@/components/platform/login-page";
import { PublicPage } from "@/components/platform/route-guards";

export default function LoginRoute() {
  return (
    <PublicPage>
      <LoginPage />
    </PublicPage>
  );
}
