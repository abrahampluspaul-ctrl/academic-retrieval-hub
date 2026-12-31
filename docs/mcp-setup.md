# MCP connection

## Endpoint

The Floot endpoint route is `/_api/mcp`. Use the production host after the app is published. The development preview host is temporary and is not a production endpoint.

## Authentication

Use HTTP Bearer authentication with the token stored server-side as `ARH_MCP_BEARER_TOKEN`. Never commit it, put it in a URL, or paste it into chat. Rotate it if exposed.

## Tools

- `search_papers`: Europe PMC biomedical literature search.
- `resolve_identifiers`: batch DOI / PMID / PMCID resolution (up to 500 inputs, deduplicated and persisted).
- `fetch_fulltext`: Europe PMC full-text XML for archived PMC articles.
- `list_library`: search saved library metadata.

## Access policy

The initial implementation retrieves metadata and full text from Europe PMC's public archive. It does not defeat publisher access controls. Publisher or institutional access must be added through an institution-approved OAuth, proxy or other licensed integration; credentials must remain in the server-side secret store and subscription content must remain within the institution's licence.

## ChatGPT and Claude

Configure a custom remote MCP connector using the HTTPS endpoint URL and a fixed Authorization header:
`Authorization: Bearer YOUR_TOKEN`.
Keep the token in the connector's secure authentication settings, not in prompts or URLs. Client availability and custom-connector controls vary by plan and workspace policy.

## Validation status

This endpoint is an early implementation. Validate protocol compatibility with MCP Inspector, ChatGPT and Claude before production use. The dashboard is intended for Floot Internal publish because its library endpoints require a signed-in Floot viewer.

Persistent paper metadata and batch records are implemented. Durable background processing, PDF/figure extraction, citation exports, broader repository fallbacks and institution-specific authentication are not yet implemented.
