import { clearFlash } from "@/lib/session";

export async function DELETE() {
  await clearFlash();
  return new Response(null, { status: 204 });
}
