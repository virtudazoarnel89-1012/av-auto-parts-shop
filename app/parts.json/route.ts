// The whole parts list for searching in the browser. The home page asks for it after the first cards are on screen.
import { getParts, pack } from "@/lib/parts";
export const dynamic = "force-static";
export const revalidate = 60;
export async function GET() { return Response.json(pack(await getParts())); }
