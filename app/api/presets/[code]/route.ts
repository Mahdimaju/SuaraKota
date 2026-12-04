import type { NextRequest } from "next/server";
import { deletePresetById, getPresetByCode } from "@/lib/preset-store";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const preset = await getPresetByCode(code);
  if (!preset) {
    return Response.json(
      { error: "Preset dengan kode tersebut tidak ditemukan." },
      { status: 404 }
    );
  }
  return Response.json({ preset });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const result = await deletePresetById(code);
  if (!result.deleted) {
    return Response.json(
      { error: "Preset tidak ditemukan atau sudah dihapus." },
      { status: 404 }
    );
  }
  return Response.json({ deleted: true, id: code });
}
