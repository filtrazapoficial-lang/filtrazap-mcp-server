#!/usr/bin/env node
'use strict';

/**
 * FiltraZap Cloud — Official MCP Server (stdio JSON-RPC 2.0)
 * Website & Free API Keys: https://filtrazap.top/api-docs
 * Zero external runtime dependencies (Node.js >= 18).
 */

const readline = require('readline');
const https = require('https');

const SERVER_INFO = {
  name: 'filtrazap-mcp-server',
  version: '1.0.0'
};

const TOOLS = [
  {
    name: 'verify_whatsapp_numbers',
    description: 'Verify if 1 to 5,000 phone numbers have an active WhatsApp account via FiltraZap Cloud (https://filtrazap.top) — 100% cloud, zero QR code, zero SIM ban risk. Supports free unlimited sandbox keys (fz_test_) and live cloud keys (fz_live_).',
    inputSchema: {
      type: 'object',
      required: ['numbers'],
      properties: {
        numbers: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of phone numbers to check (e.g. ["5511999998888", "5511999990000"]).'
        },
        countryCode: {
          type: 'string',
          description: 'Default country DDI if omitted in numbers (default: "55").',
          default: '55'
        },
        apiKey: {
          type: 'string',
          description: 'Optional FiltraZap API Key (fz_test_ or fz_live_). Defaults to FILTRAZAP_API_KEY env var.'
        }
      }
    }
  },
  {
    name: 'format_whatsapp_numbers',
    description: 'Offline zero-cost phone list normalizer: strips punctuation, applies default country code (+55 or international E.164), inserts missing Brazilian 9th mobile digit, and removes duplicates.',
    inputSchema: {
      type: 'object',
      required: ['numbers'],
      properties: {
        numbers: {
          type: 'array',
          items: { type: 'string' },
          description: 'Raw phone strings to standardize and deduplicate.'
        },
        countryCode: {
          type: 'string',
          description: 'Default country DDI (default: "55" for Brazil with 9th-digit mobile rule).',
          default: '55'
        }
      }
    }
  },
  {
    name: 'get_filtrazap_quota',
    description: 'Check FiltraZap Cloud API status and remaining daily/package verification credits.',
    inputSchema: {
      type: 'object',
      properties: {
        apiKey: {
          type: 'string',
          description: 'Optional FiltraZap API Key. Defaults to FILTRAZAP_API_KEY env var.'
        }
      }
    }
  }
];

function httpJsonRequest(method, path, apiKey, payload) {
  return new Promise((resolve, reject) => {
    const bodyStr = payload ? JSON.stringify(payload) : '';
    const headers = {
      'Accept': 'application/json',
      'User-Agent': 'FiltraZap-MCP-Server/1.0 (+https://filtrazap.top)'
    };
    if (apiKey) headers['X-API-Key'] = apiKey;
    if (payload) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(bodyStr, 'utf8');
    }

    const req = https.request({
      hostname: 'filtrazap.top',
      port: 443,
      path,
      method,
      headers,
      timeout: 30000
    }, (res) => {
      let chunks = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { chunks += c; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(chunks) });
        } catch (_) {
          resolve({ status: res.statusCode, data: { raw: chunks } });
        }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('Request timeout to filtrazap.top'));
    });
    if (payload) req.write(bodyStr);
    req.end();
  });
}

function normalizePhone(raw, ddi) {
  let digits = String(raw || '').replace(/\D+/g, '').replace(/^0+/, '');
  if (!digits) return null;
  if (ddi === '55') {
    if (digits.length === 10 || digits.length === 11) digits = '55' + digits;
    if (digits.length === 12 && digits.startsWith('55') && ['6', '7', '8', '9'].includes(digits.charAt(4))) {
      digits = digits.slice(0, 4) + '9' + digits.slice(4);
    }
  } else if (ddi && !digits.startsWith(ddi) && digits.length <= 10) {
    digits = ddi + digits;
  }
  return (digits.length >= 10 && digits.length <= 15) ? digits : null;
}

async function handleToolCall(name, args) {
  const safeArgs = args || {};
  if (name === 'format_whatsapp_numbers') {
    const ddi = String(safeArgs.countryCode || '55').replace(/\D+/g, '') || '55';
    const list = Array.isArray(safeArgs.numbers) ? safeArgs.numbers : [];
    const seen = new Set();
    const validFormat = [];
    let duplicatesRemoved = 0;
    let malformedSkipped = 0;

    for (const item of list) {
      const n = normalizePhone(item, ddi);
      if (!n) { malformedSkipped++; continue; }
      if (seen.has(n)) { duplicatesRemoved++; continue; }
      seen.add(n);
      validFormat.push(n);
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          tool: 'FiltraZap Offline Formatter (https://filtrazap.top/ferramentas/formatar-planilha-whatsapp)',
          countryCode: ddi,
          total_input: list.length,
          standardized_count: validFormat.length,
          duplicates_removed: duplicatesRemoved,
          malformed_skipped: malformedSkipped,
          numbers: validFormat
        }, null, 2)
      }]
    };
  }

  if (name === 'verify_whatsapp_numbers') {
    const apiKey = safeArgs.apiKey || process.env.FILTRAZAP_API_KEY || '';
    if (!apiKey) {
      return {
        isError: true,
        content: [{
          type: 'text',
          text: 'Missing FILTRAZAP_API_KEY. Create a free account and generate an unlimited free Sandbox key (fz_test_) or Live Cloud key (fz_live_) at https://filtrazap.top/integracoes-api.html (Docs: https://filtrazap.top/api-docs).'
        }]
      };
    }
    const numbers = Array.isArray(safeArgs.numbers) ? safeArgs.numbers : [];
    const countryCode = String(safeArgs.countryCode || '55');
    const resp = await httpJsonRequest('POST', '/api/v1/verify', apiKey, { numbers, countryCode });
    return {
      isError: resp.status >= 400,
      content: [{ type: 'text', text: JSON.stringify(resp.data, null, 2) }]
    };
  }

  if (name === 'get_filtrazap_quota') {
    const apiKey = safeArgs.apiKey || process.env.FILTRAZAP_API_KEY || '';
    if (!apiKey) {
      const health = await httpJsonRequest('GET', '/api/v1/health', '', null);
      return {
        content: [{
          type: 'text',
          text: JSON.stringify({
            gateway_health: health.data,
            note: 'Set FILTRAZAP_API_KEY (get free fz_test_ or fz_live_ at https://filtrazap.top/integracoes-api.html) to inspect account quota.'
          }, null, 2)
        }]
      };
    }
    const quota = await httpJsonRequest('GET', '/api/v1/quota', apiKey, null);
    return {
      isError: quota.status >= 400,
      content: [{ type: 'text', text: JSON.stringify(quota.data, null, 2) }]
    };
  }

  return {
    isError: true,
    content: [{ type: 'text', text: `Unknown tool: ${name}` }]
  };
}

function sendResponse(id, result) {
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result }) + '\n');
}

function sendError(id, code, message) {
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } }) + '\n');
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch (_) {
    sendError(null, -32700, 'Parse error');
    return;
  }

  const { id, method, params } = msg;

  // Notifications have no id
  if (id === undefined || id === null) return;

  try {
    if (method === 'initialize') {
      const clientProto = (params && params.protocolVersion) ? params.protocolVersion : '2024-11-05';
      sendResponse(id, {
        protocolVersion: clientProto,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO
      });
    } else if (method === 'ping') {
      sendResponse(id, {});
    } else if (method === 'tools/list') {
      sendResponse(id, { tools: TOOLS });
    } else if (method === 'tools/call') {
      const toolName = params && params.name;
      const toolArgs = (params && params.arguments) || {};
      const res = await handleToolCall(toolName, toolArgs);
      sendResponse(id, res);
    } else {
      sendError(id, -32601, `Method not found: ${method}`);
    }
  } catch (err) {
    sendError(id, -32603, err && err.message ? err.message : 'Internal error');
  }
});
