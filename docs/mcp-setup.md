# MCP connection

## Endpoint

The Floot development endpoint uses the route `/_api/mcp`. The preview URL is temporary and must not be used as a production endpoint. After publishing the Floot project, use its production host with the same route.

## Authentication

Use HTTP Bearer authentication. The token is stored server-side as `ARH_MCP_BEARER_TOKEN`. Never commit it, put it in a URL, or paste it into chat. Rotate it if exposed.

## Tools

- `search_papers`: Europe PMC biomedical literature search.
- `resolve_identifiers`: batch DOI / PMID / PMCID resolution (up to 500 inputs, deduplicated).
- `fetch_fulltext`: Europe PMC full-text XML for archived PMC articles.

## Access policy

The initial implementation retrieves metadata and full text from Europe PMC's public archive. It does not defeat publisher access controls. Publisher or institutional access must be added through an institution-approved OAuth, proxy or other licensed integration; credentials must remain in the server-side secret store and subscription content must remain within the institution's licence.

## Validation status

This endpoint is an early implementation. Validate protocol compatibility with MCP Inspector, ChatGPT and Claude before production use. The dashboard's example records are illustrative. Persistent paper storage, queued batch processing, PDF/figure extraction, citation exports, broader repository fallbacks and institution-specific authentication are not yet implemented.
