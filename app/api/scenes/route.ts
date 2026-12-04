import { listScenes } from "@/lib/preset-store";

export async function GET() {
  const scenes = await listScenes();
  return Response.json({ scenes });
}
