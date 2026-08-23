import WorkspaceBoardPage from "../page";

export default async function ChatPlaceholder({ params }: { params: Promise<{ workspaceId: string }> }) {
  await params;
  return <WorkspaceBoardPage />;
}
