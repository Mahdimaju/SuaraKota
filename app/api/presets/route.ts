import { createPreset, listPresets } from "@/lib/preset-store";

export async function GET() {
  const data = await listPresets();
  return Response.json(data);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Body permintaan harus berupa JSON yang valid." },
      { status: 400 }
    );
  }

  const result = await createPreset(body);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  return Response.json({ preset: result.preset }, { status: 201 });
}
