import { MessageSquare } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { ComingSoon } from "@/components/coming-soon";

export default async function ChatPlaceholder({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  return <AppShell workspaceId={workspaceId}><ComingSoon icon={MessageSquare} title="Cited chat is coming soon" description="The server chat route is not mounted yet. Your source library is ready while this workspace is being connected." /></AppShell>;
}
