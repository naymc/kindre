import { ChatPage } from "@/components/platform/chat-page";
import { ProtectedPage } from "@/components/platform/route-guards";

type ChatRouteProps = {
  params: Promise<{
    companionId: string;
  }>;
};

export default async function ChatRoute({ params }: ChatRouteProps) {
  const { companionId } = await params;

  return (
    <ProtectedPage>
      <ChatPage companionId={companionId} />
    </ProtectedPage>
  );
}
