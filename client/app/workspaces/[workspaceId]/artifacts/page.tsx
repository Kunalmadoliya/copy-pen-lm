import { Sparkles } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { ComingSoon } from "@/components/coming-soon";

export default async function ArtifactsPlaceholder({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  return <AppShell workspaceId={workspaceId}><ComingSoon icon={Sparkles} title="Study tools are coming soon" description="Summaries, flashcards, quizzes, mind maps, and reports will appear here when artifact routes are mounted." /></AppShell>;
}
