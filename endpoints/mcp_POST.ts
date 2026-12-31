import { schema } from "./mcp_POST.schema";
import { db } from "../helpers/db";

export const flootPublic = true;
export const flootPreviewPublic = true;
export const flootPreflight = true;

const tools = [
  { name: "search_papers", description: "Search biomedical literature in Europe PMC. Returns metadata and full-text availability indicators.", inputSchema: { type: "object", properties: { query: { type: "string", description: "Europe PMC query syntax, e.g. TITLE_ABS:(acute pancreatitis AND coronary)" }, pageSize: { type: "integer", minimum: 1, maximum: 100 } }, required: ["query"] } },
  { name: "resolve_identifiers", description: "Resolve up to 500 DOI, PMID or PMCID identifiers in a batch, deduplicate records and report open-access full-text locations when available.", inputSchema: { type: "object", properties: { identifiers: { type: "array", items: { type: "string", minLength: 3, maxLength: 250 }, minItems: 1, maxItems: 500 } }, required: ["identifiers"] } },
  { name: "fetch_fulltext", description: "Retrieve full text from Europe PMC when the article is openly available. Does not bypass publisher access controls.", inputSchema: { type: "object", properties: { pmcid: { type: "string", description: "PMCID such as PMC1234567" }, doi: { type: "string" }, pmid: { type: "string" } } } },
  { name: "list_library", description: "List saved research-library records with optional title/identifier search.", inputSchema: { type: "object", properties: { query: { type: "string" }, limit: { type: "integer", minimum: 1, maximum: 100 }, offset: { type: "integer", minimum: 0 } } } },
];

const json = (body: unknown, status = 200, origin = "*") => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "authorization, content-type, mcp-protocol-version", "Access-Control-Allow-Methods": "POST, OPTIONS", "Cache-Control": "no-store" } });
const rpcError = (id: unknown, code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

async function epmc(url: string) {
  const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "AcademicRetrievalHub/0.1 (research retrieval)" } });
  if (!res.ok) throw new Error(`Europe PMC returned HTTP ${res.status}`);
  return res.json();
}

async function resolveOne(raw: string) {
  const id = raw.trim();
  const doi = id.replace(/^https?:\/\/doi\.org\//i, "").replace(/^doi:/i, "");
  const pmid = id.replace(/^PMID\s*:\s*/i, "");
  const pmcid = id.replace(/^PMCID\s*:\s*/i, "");
  const field = /^PMC\d+$/i.test(pmcid) ? `EXT_ID:${pmcid}` : /^\d+$/.test(pmid) && /^(PMID\s*:|\d+$)/i.test(id) ? `EXT_ID:${pmid}` : `DOI:${doi}`;
  const data: any = await epmc(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(field)}&format=json&pageSize=3&resultType=core`);
  const item = (data.resultList?.result ?? []).find((x: any) => !x.isPreprint) ?? data.resultList?.result?.[0];
  if (!item) return { input: id, found: false, status: "not_found" };
  const urls = (item.fullTextUrlList?.fullTextUrl ?? []).map((x: any) => ({ url: x.url, availability: x.availability, documentStyle: x.documentStyle }));
  return { input: id, found: true, title: item.title, authors: item.authorString, journal: item.journalTitle, year: item.pubYear, doi: item.doi, pmid: item.pmid, pmcid: item.pmcid, abstract: item.abstractText, isOpenAccess: item.isOpenAccess === "Y", fullTextUrls: urls, source: "Europe PMC" };
}

async function savePaper(record: any) {
  if (!record?.found) return null;
  const canonicalKey = record.doi ? `doi:${String(record.doi).toLowerCase()}` : record.pmid ? `pmid:${record.pmid}` : record.pmcid ? `pmcid:${String(record.pmcid).toUpperCase()}` : `title:${String(record.title ?? "").toLowerCase().slice(0, 180)}`;
  const row = await db.insertInto("arhPapers").values({
    canonicalKey, doi: record.doi ?? null, pmid: record.pmid ?? null, pmcid: record.pmcid ?? null,
    title: record.title ?? "", authors: record.authors ?? null, journal: record.journal ?? null,
    publicationYear: record.year && /^\\d{4}$/.test(String(record.year)) ? Number(record.year) : null,
    abstract: record.abstract ?? null, source: "Europe PMC", isOpenAccess: !!record.isOpenAccess,
    fullTextUrls: (record.fullTextUrls ?? []) as any, retrievalStatus: record.pmcid ? "open_fulltext_available" : "metadata_only",
  }).onConflict((oc) => oc.column("canonicalKey").doUpdateSet({
    title: record.title ?? "", authors: record.authors ?? null, journal: record.journal ?? null,
    abstract: record.abstract ?? null, pmid: record.pmid ?? null, pmcid: record.pmcid ?? null,
    isOpenAccess: !!record.isOpenAccess, fullTextUrls: (record.fullTextUrls ?? []) as any,
    updatedAt: new Date(),
  })).returning("id").executeTakeFirstOrThrow();
  return String(row.id);
}

async function callTool(name: string, args: any) {
  if (name === "search_papers") {
    if (typeof args.query !== "string" || !args.query.trim()) throw new Error("query is required");
    const pageSize = Math.max(1, Math.min(100, Number(args.pageSize ?? 25)));
    const data: any = await epmc(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(args.query)}&format=json&pageSize=${pageSize}&resultType=core`);
    return { hitCount: data.hitCount, results: (data.resultList?.result ?? []).map((x: any) => ({ title: x.title, authors: x.authorString, journal: x.journalTitle, year: x.pubYear, doi: x.doi, pmid: x.pmid, pmcid: x.pmcid, abstract: x.abstractText, isOpenAccess: x.isOpenAccess === "Y", fullTextUrls: x.fullTextUrlList?.fullTextUrl ?? [] })) };
  }
  if (name === "resolve_identifiers") {
    if (!Array.isArray(args.identifiers) || args.identifiers.length < 1 || args.identifiers.length > 500) throw new Error("identifiers must contain 1–500 values");
    const unique: string[] = [...new Set<string>(args.identifiers.map((x: unknown) => String(x).trim()).filter(Boolean))];
    const results: any[] = [];
    for (let i = 0; i < unique.length; i += 5) {
      const batch = await Promise.all(unique.slice(i, i + 5).map(async (id: string) => { try { return await resolveOne(id); } catch (e) { return { input: id, found: false, status: "lookup_error", error: String(e).slice(0, 250) }; } }));
      results.push(...batch);
    }
    const batch = await db.insertInto("arhBatches").values({ submittedCount: args.identifiers.length, uniqueCount: unique.length, resolvedCount: results.filter(x => x.found).length, failedCount: results.filter(x => !x.found).length, status: "completed", completedAt: new Date() }).returning("id").executeTakeFirstOrThrow();
    for (const record of results) {
      let paperId: string | null = null;
      if (record.found) paperId = await savePaper(record);
      await db.insertInto("arhBatchItems").values({ batchId: batch.id, inputIdentifier: record.input, paperId, status: record.found ? "resolved" : (record.status ?? "not_found"), error: record.error ?? null }).execute();
    }
    return { batchId: String(batch.id), submitted: args.identifiers.length, unique: unique.length, resolved: results.filter(x => x.found).length, results };
  }
  if (name === "list_library") {
    const limit = Math.max(1, Math.min(100, Number(args.limit ?? 25)));
    const offset = Math.max(0, Number(args.offset ?? 0));
    let q = db.selectFrom("arhPapers").selectAll();
    if (typeof args.query === "string" && args.query.trim()) {
      const term = `%${args.query.trim().replace(/[%_]/g, "\\$&")}%`;
      q = q.where((eb) => eb.or([eb("title", "ilike", term), eb("doi", "ilike", term), eb("pmid", "ilike", term), eb("pmcid", "ilike", term)]));
    }
    const rows = await q.orderBy("updatedAt", "desc").limit(limit).offset(offset).execute();
    const countRow = await db.selectFrom("arhPapers").select((eb) => eb.fn.countAll().as("count")).executeTakeFirst();
    return { total: Number(countRow?.count ?? 0), items: rows };
  }
  if (name === "fetch_fulltext") {
    const key = args.pmcid || args.pmid || args.doi;
    if (!key) throw new Error("Provide pmcid, pmid or doi");
    const record: any = await resolveOne(String(key));
    if (!record.found) return record;
    if (!record.pmcid) return { ...record, fullTextRetrieved: false, reason: "No Europe PMC full-text archive record. Use an open-access URL or your institution's authorised access." };
    const res = await fetch(`https://www.ebi.ac.uk/europepmc/webservices/rest/${encodeURIComponent(record.pmcid)}/fullTextXML`, { headers: { Accept: "application/xml", "User-Agent": "AcademicRetrievalHub/0.1" } });
    if (!res.ok) return { ...record, fullTextRetrieved: false, reason: `Europe PMC full-text XML returned HTTP ${res.status}` };
    const xml = await res.text();
    return { metadata: record, fullTextRetrieved: true, format: "JATS XML", text: xml.slice(0, 1_500_000), truncated: xml.length > 1_500_000, source: "Europe PMC PMC archive" };
  }
  throw new Error(`Unknown tool: ${name}`);
}

export async function handle(request: Request) {
  const origin = request.headers.get("origin") ?? "*";
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "authorization, content-type, mcp-protocol-version", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "600" } });
  const expected = (process.env as Record<string, string | undefined>).ARH_MCP_BEARER_TOKEN;
  if (!expected) return json(rpcError(null, -32000, "MCP access token is not configured. Complete the secure credential connection in the project."), 503, origin);
  const auth = request.headers.get("authorization") ?? "";
  if (auth !== `Bearer ${expected}`) return json(rpcError(null, -32001, "Unauthorized"), 401, origin);
  try {
    const body = schema.parse(JSON.parse(await request.text()));
    const id = body.id ?? null;
    if (body.method === "initialize") return json({ jsonrpc: "2.0", id, result: { protocolVersion: "2025-03-26", capabilities: { tools: {} }, serverInfo: { name: "academic-retrieval-hub", version: "0.1.0" } } }, 200, origin);
    if (body.method === "notifications/initialized") return json({ jsonrpc: "2.0", id: null, result: {} }, 202, origin);
    if (body.method === "ping") return json({ jsonrpc: "2.0", id, result: {} }, 200, origin);
    if (body.method === "tools/list") return json({ jsonrpc: "2.0", id, result: { tools } }, 200, origin);
    if (body.method === "tools/call") {
      const p: any = body.params ?? {};
      const result = await callTool(String(p.name ?? ""), p.arguments ?? {});
      return json({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result, isError: false } }, 200, origin);
    }
    if (body.method.startsWith("notifications/")) return json({ jsonrpc: "2.0", id: null, result: {} }, 202, origin);
    return json(rpcError(id, -32601, `Method not found: ${body.method}`), 200, origin);
  } catch (e) {
    return json(rpcError(null, -32602, e instanceof Error ? e.message : "Invalid request"), 400, origin);
  }
}