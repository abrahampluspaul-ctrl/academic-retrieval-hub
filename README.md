# Academic Retrieval Hub

A cloud-hosted academic literature retrieval workspace with a shared Model Context Protocol (MCP) endpoint for ChatGPT and Claude.

## Current MVP

The current implementation is hosted in Floot. This repository is a source snapshot and integration handoff; it is not yet a standalone deployable package.

### MCP tools

- `search_papers` — search Europe PMC biomedical literature.
- `resolve_identifiers` — resolve and deduplicate up to 500 DOI, PMID or PMCID identifiers.
- `fetch_fulltext` — retrieve archived Europe PMC full-text XML when available.

### Access and safety

Retrieval is limited to public metadata and legitimately accessible open full text. The service does not bypass publisher paywalls or institutional access controls. Institutional integrations must use user-authorized, institution-approved OAuth/proxy methods and comply with licence terms. Never commit tokens or credentials.

### Current limitations

- The dashboard still contains clearly labelled illustrative sample records.
- Batch retrieval is exposed through MCP; the dashboard batch button is not yet wired to the API.
- Persistent library storage, queued jobs, PDF extraction, figures/tables, citation exports, broader OA sources and institution-specific integrations remain to be implemented.
- The MCP endpoint needs protocol validation with MCP Inspector, ChatGPT and Claude before production rollout.

## Floot project

Project: `99470347-7652-45c2-b736-c84c9822b225`

The live development preview is managed by Floot. The production endpoint must be taken from the published Floot app; do not use the temporary preview host for production clients.

See [MCP setup](docs/mcp-setup.md) for connection details and limitations.
