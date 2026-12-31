# Academic Retrieval Hub

A cloud-hosted academic literature retrieval workspace with a shared Model Context Protocol (MCP) endpoint for ChatGPT and Claude.

## Implemented MVP

- Responsive research-library dashboard.
- Floot Postgres persistence for papers, retrieval batches and per-identifier outcomes.
- Private dashboard endpoints protected by Floot viewer authentication (intended for an internal Floot publish).
- MCP endpoint protected by a server-side bearer token.
- Europe PMC search, DOI/PMID/PMCID resolution (up to 500 identifiers per batch), saved library listing and PMC full-text XML retrieval.
- Duplicate paper records are upserted by a canonical DOI/PMID/PMCID key.

## MCP tools

- `search_papers` — search Europe PMC biomedical literature.
- `resolve_identifiers` — batch resolve up to 500 DOI/PMID/PMCID identifiers and persist results.
- `fetch_fulltext` — retrieve archived Europe PMC full-text XML for PMCID records.
- `list_library` — search saved paper metadata.

## Access and safety

Retrieval is limited to public metadata and legitimately accessible open full text. The service does not bypass publisher paywalls or institutional access controls. Institutional integrations must use user-authorized, institution-approved OAuth/proxy methods and comply with licence terms. Never commit tokens or credentials.

The dashboard's private library endpoints use Floot viewer authentication. Publish the app using Floot's **Internal publish** mode; a public publish would not provide the required viewer identity and the dashboard endpoints will reject requests.

## Current limitations

- The service currently uses Europe PMC only; Unpaywall, OpenAlex, CORE, OpenAIRE and publisher OA integrations remain pending.
- Batch processing currently runs synchronously, with no durable background queue or live progress updates.
- Full-text XML can be fetched through MCP, but PDF storage, PDF text extraction, figure/table extraction and citation export remain pending.
- Institutional SSO/proxy integrations are not yet implemented.
- The MCP endpoint still needs validation with MCP Inspector, ChatGPT and Claude.
- Production publishing and end-to-end client tests are pending.

## Floot project

Project: `99470347-7652-45c2-b736-c84c9822b225`

See [MCP setup](docs/mcp-setup.md) for connection details and limitations.
