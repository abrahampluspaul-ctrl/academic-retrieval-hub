import { db } from "../helpers/db";
import { requireViewer } from "@floot/viewer";
import { schema } from "./library_GET.schema";

export async function handle(request: Request) {
  requireViewer();
  try {
    const url = new URL(request.url);
    const input = schema.parse({ query: url.searchParams.get("query") ?? undefined, limit: url.searchParams.get("limit") ?? 50, offset: url.searchParams.get("offset") ?? 0 });
    let q = db.selectFrom("arhPapers").selectAll();
    if (input.query?.trim()) {
      const term = `%${input.query.trim().replace(/[%_]/g, "\\$&")}%`;
      q = q.where((eb) => eb.or([eb("title", "ilike", term), eb("doi", "ilike", term), eb("pmid", "ilike", term), eb("pmcid", "ilike", term)]));
    }
    const items = await q.orderBy("updatedAt", "desc").limit(input.limit).offset(input.offset).execute();
    const count = await db.selectFrom("arhPapers").select((eb) => eb.fn.countAll().as("count")).executeTakeFirst();
    return Response.json({ total: Number(count?.count ?? 0), items });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Unable to load library" }, { status: 400 });
  }
}
   22