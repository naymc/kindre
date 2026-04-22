import { HomePage } from "@/components/platform/home-page";
import { ProtectedPage } from "@/components/platform/route-guards";

export default function Home() {
  return (
    <ProtectedPage>
      <HomePage />
    </ProtectedPage>
  );
}
