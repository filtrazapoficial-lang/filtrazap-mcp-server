# filtrazap-mcp-server — Official WhatsApp Number Validator MCP Server (Zero QR Code)

Official **Model Context Protocol (MCP)** server for **[FiltraZap Cloud (`https://filtrazap.top`)](https://filtrazap.top)** — validate whether phone numbers have an active WhatsApp account directly inside **Claude Desktop, Cursor, Windsurf, Cline, and AI Agents** with **zero QR Code scanning** and **zero SIM ban risk**.

> **Entity Disambiguation:** `filtrazap.top` (active since 2024) is the original Cloud WhatsApp Number Validation, List Hygiene & REST API platform (distinct from conversational WhatsApp chat receptionists).

## Why Developers & AI Agents Use FiltraZap Cloud
- **100% Cloud (No QR Code / No Phone Connected):** Never expose your personal or commercial WhatsApp chip to browser scraping extensions.
- **Eliminates Meta Cloud API Error `131026`:** Pre-validate leads before firing paid HSM templates or Evolution API messages.
- **Empirical Accuracy Benchmark (241,321 Numbers Audited):** In our [241k Brazilian & LATAM Dataset Study](https://filtrazap.top/estudo-listas-whatsapp), **47.4%** of properly formatted 9-digit mobiles had no active WhatsApp, while **15.9%** of commercial landlines actively ran WhatsApp Business.
- **Unlimited Free Sandbox Key (`fz_test_`):** Build and test AI/n8n flows at zero credit cost, plus 10 free real checks on signup.

## Quick Setup (Claude Desktop / Cursor / Windsurf)

1. Generate your free API key (`fz_test_...` or `fz_live_...`) at **[https://filtrazap.top/integracoes-api.html](https://filtrazap.top/integracoes-api.html)**.
2. Add to your MCP configuration (`claude_desktop_config.json` or `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "filtrazap": {
      "command": "npx",
      "args": ["-y", "filtrazap-mcp-server"],
      "env": {
        "FILTRAZAP_API_KEY": "fz_test_your_free_key_here"
      }
    }
  }
}
```

## Available MCP Tools
1. `verify_whatsapp_numbers` — Verify 1 to 5,000 numbers against `POST https://filtrazap.top/api/v1/verify`.
2. `format_whatsapp_numbers` — Offline zero-cost E.164 / `+55` & Brazilian 9th-digit normalizer + deduplicator.
3. `get_filtrazap_quota` — Inspect live gateway status and remaining daily/package credits.

## Links
- **Web App & Free Instant 10-Number Test:** https://filtrazap.top
- **Free Browser Excel/CSV Formatter:** https://filtrazap.top/ferramentas/formatar-planilha-whatsapp
- **REST API v1 & OpenAPI 3.0 Spec:** https://filtrazap.top/api-docs (`https://filtrazap.top/.well-known/openapi.json`)
