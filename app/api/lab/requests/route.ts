const samples = {
  "studio-light": { id: "studio-light", title: "Studio light", state: "ready" },
  "terrain-mesh": { id: "terrain-mesh", title: "Terrain mesh", state: "draft" },
} as const;

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const headers = { "Cache-Control": "no-store" };
  if (!id || !/^[a-z0-9-]{1,32}$/.test(id)) {
    return Response.json(
      { error: "invalid_id", message: "Use 1 to 32 lowercase letters, numbers, or dashes." },
      { status: 422, headers },
    );
  }
  if (!Object.hasOwn(samples, id)) {
    return Response.json(
      { error: "not_found", message: "No item matches this ID." },
      { status: 404, headers },
    );
  }
  return Response.json({ data: samples[id as keyof typeof samples] }, { headers });
}
