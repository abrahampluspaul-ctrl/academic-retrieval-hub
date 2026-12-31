import { db } from "../helpers/db";
import { requireViewer } from "@floot/viewer";
import { schema } from "./batch_POST.schema";

async function lookup(identifier: string) {
  const id = identifier.trim();
  let doi = id;
  if (doi.toLowerCase().startsWith("https://doi.org/")) doi = doi.slice(16);
  if (doi.toLowerCase().startsWith("http://doi.org/")) doi = doi.slice(15);
  if (doi.toLowerCase().startsWith("doi:")) doi = doi.slice(4);
  const pmid = id.toUpperCase().startsWith("PMID:") ? id.slice(5).trim() : id;
  const pmcid = id.toUpperCase().startsWith("PMCID:") ? id.slice(6).trim() : id;
  const numericPmid = pmid.length > 0 && [...pmid].every(c => c >= "0" && c <= "9");
  const isPmcid = pmcid.toUpperCase().startsWith("PMC") && [...pmcid.slice(3)].every(c => c >= "0" && c <= "9");
  const field = isPmcid ? `EXT_ID:${pmcid}` : numericPmid ? `EXT_ID:${pmid}` : `DOI:${doi}`;
  const response = await fetch(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(field)}&format=json&pageSize=2&resultType=core`, { headers: { Accept: "application/json", "User-Agent": "AcademicRetrievalHub/0.1" } });
  if (!response.ok) throw new Error(`Europe PMC HTTP ${response.status}`);
  const data: any = await response.json();
  const item = (data.resultList?.result ?? []).find((x: any) => !x.isPreprint) ?? data.resultList?.result?.[0];
  if (!item) return { input: id, found: false, status: "not_found" };
  const record = { input: id, found: true, doi: item.doi ?? null, pmid: item.pmid ?? null, pmcid: item.pmcid ?? null, title: item.title ?? "", authors: item.authorString ?? null, journal: item.journalTitle ?? null, year: item.pubYear ?? null, abstract: item.abstractText ?? null, isOpenAccess: item.isOpenAccess === "Y", fullTextUrls: item.fullTextUrlList?.fullTextUrl ?? [] };
  const canonicalKey = record.doi ? `doi:${record.doi.toLowerCase()}` : record.pmid ? `pmid:${record.pmid}` : `pmcid:${String(record.pmcid).toUpperCase()}`;
  const validYear = record.year && String(record.year).length === 4 && [...String(record.year)].every(c => c >= "0" && c <= "9");
  const saved = await db.insertInto("arhPapers").values({ canonicalKey, doi: record.doi, pmid: record.pmid, pmcid: record.pmcid, title: record.title, authors: record.authors, journal: record.journal, publicationYear: validYear ? Number(record.year) : null, abstract: record.abstract, isOpenAccess: record.isOpenAccess, fullTextUrls: record.fullTextUrls as any, retrievalStatus: record.pmcid ? "open_fulltext_available" : "metadata_only" }).onConflict((oc) => oc.column("canonicalKey").doUpdateSet({ title: record.title, authors: record.authors, journal: record.journal, abstract: record.abstract, pmid: record.pmid, pmcid: record.pmcid, isOpenAccess: record.isOpenAccess, fullTextUrls: record.fullTextUrls as any, updatedAt: new Date() })).returning("id").executeTakeFirstOrThrow();
  return { ...record, paperId: String(saved.id) };
}

export async function handle(request: Request) {
  requireViewer();
  try {
    const body = schema.parse(await request.json());
    const unique = [...new Set(body.identifiers)];
    const results: any[] = [];
    for (let i = 0; i < unique.length; i += 5) {
      const part = await Promise.all(unique.slice(i, i + 5).map(async (id) => { try { return await lookup(id); } catch (e) { return { input: id, found: false, status: "lookup_error", error: String(e).slice(0, 240) }; } }));
      results.push(...part);
    }
    const batch = await db.insertInto("arhBatches").values({ submittedCount: body.identifiers.length, uniqueCount: unique.length, resolvedCount: results.filter(x => x.found).length, failedCount: results.filter(x => !x.found).length, status: "completed", completedAt: new Date() }).returning("id").executeTakeFirstOrThrow();
    for (const item of results) await db.insertInto("arhBatchItems").values({ batchId: batch.id, inputIdentifier: item.input, paperId: item.paperId ?? null, status: item.found ? "resolved" : item.status, error: item.error ?? null }).execute();
    return Response.json({ batchId: String(batch.id), submitted: body.identifiers.length, unique: unique.length, resolved: results.filter(x => x.found).length, failed: results.filter(x => !x.found).length });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Batch retrieval failed" }, { status: 400 });
  }
}
   45