import WorkspaceBoardPage from "../page";

export default async function ArtifactsPlaceholder({ params }: { params: Promise<{ workspaceId: string }> }) {
  await params;
  return <WorkspaceBoardPage />;
}
