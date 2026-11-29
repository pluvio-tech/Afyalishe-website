/**
 * Local Node.js dev harness for workers/chat-api/src/index.js
 * Mirrors Cloudflare Workers AI streaming SSE responses using real grounded [Tool Context]
 * and enforces exact Worker CORS, payload validation, and IP rate limiting locally on :8787.
 */

import http from 'node:http';
import worker from './src/index.js';
import { KNOWLEDGE_BASE } from '../../src/config/chatbot-prompt.js';

const PORT = Number(process.env.CHAT_DEV_PORT || 8787);
const rateBuckets = new Map();

function localRateLimiter(clientIp, limits) {
  const nowSec = Math.floor(Date.now() / 1000);
  const bucket = Math.floor(nowSec / limits.rateLimitWindowSec);
  const key = `${clientIp}:${bucket}`;
  const count = rateBuckets.get(key) || 0;
  const retryAfter = limits.rateLimitWindowSec - (nowSec % limits.rateLimitWindowSec) || limits.rateLimitWindowSec;

  if (count >= limits.rateLimitMaxRequests) {
    return { allowed: false, remaining: 0, retryAfter };
  }
  rateBuckets.set(key, count + 1);
  return {
    allowed: true,
    remaining: Math.max(0, limits.rateLimitMaxRequests - (count + 1)),
    retryAfter
  };
}

function buildLocalGroundedReply(messages) {
  const userText = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const toolSys = messages.find((m) => m.role === 'system' && m.content.startsWith('[Tool Context]'));
  let toolData = [];
  if (toolSys) {
    try {
      toolData = JSON.parse(toolSys.content.replace('[Tool Context]\n', ''));
    } catch {
      toolData = [];
    }
  }

  const lines = [];
  const productTool = toolData.find((t) => t.tool === 'lookup_product');
  const stockistTool = toolData.find((t) => t.tool === 'find_stockists');
  const deliveryTool = toolData.find((t) => t.tool === 'estimate_delivery');
  const orderTool = toolData.find((t) => t.tool === 'build_whatsapp_order_link');

  if (productTool?.result?.items?.length) {
    const items = productTool.result.items.slice(0, 3);
    lines.push('Here are the Afyalishe natural products matching your question:');
    for (const item of items) {
      const extra = [
        `Sizes: ${item.sizes.join(', ')}`,
        item.flavours?.length ? `Flavours: ${item.flavours.join(', ')}` : null,
        item.allergenWarning ? `Allergen notice: **${item.allergenWarning}**` : null
      ]
        .filter(Boolean)
        .join(' · ');
      lines.push(`- **[${item.name}](${item.url})** (${extra}) — Suggested use: *${item.suggestedUse}*`);
    }
  }

  if (stockistTool?.result?.matchedTowns?.length) {
    lines.push('');
    lines.push('You can find Afyalishe products at these locations:');
    for (const s of stockistTool.result.matchedTowns.slice(0, 4)) {
      const bits = [];
      if (s.companyShop) bits.push(s.companyShop);
      if (s.stores?.length) bits.push(`Supermarkets: ${s.stores.join(', ')}`);
      lines.push(`- **${s.town}:** ${bits.join(' | ')}`);
    }
    lines.push('See the full directory on [Where to Buy](where-to-buy.html).');
  }

  if (deliveryTool?.result?.zones?.length) {
    lines.push('');
    lines.push('Kenyan delivery rates & turnaround:');
    for (const z of deliveryTool.result.zones) {
      lines.push(`- **${z.name}:** KES ${z.feeKes} (${z.turnaround})`);
    }
  }

  if (orderTool?.result?.whatsappUrl) {
    lines.push('');
    lines.push(
      `Prices are confirmed directly on request. You can [Order on WhatsApp](${orderTool.result.whatsappUrl}) or call ${KNOWLEDGE_BASE.company.phones[0]}.`
    );
  }

  if (lines.length === 0) {
    lines.push(
      `Welcome to **Afyalishe Wellness** ("${KNOWLEDGE_BASE.company.tagline}"). We craft 11 natural functional foods in Nyeri including Chia Oil, Chia Yoghurt, Yacon Kefir, and Hibiscus Herbal Teas — all free from artificial additives.`
    );
    lines.push('');
    lines.push(
      'Ask me about specific products, gut-health recommendations, stockists across Kenya, delivery rates, or visit [Shop All 11 Products](shop.html).'
    );
  } else if (/treat|cure|disease|medic|diagnos|illness/i.test(userText)) {
    lines.push('');
    lines.push(
      'Note: Afyalishe foods nourish everyday vitality and gut balance, and do not replace prescribed medical care. Visit [Wellness Services](services.html) to inquire about nutritional consulting.'
    );
  }

  return lines.join('\n');
}

const mockEnv = {
  AI_MODEL: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  __LOCAL_RATE_LIMITER: localRateLimiter,
  AI: {
    async run(_model, { messages }) {
      const replyText = buildLocalGroundedReply(messages);
      const chunks = replyText.match(/.{1,14}(\s|$)|\S+\s*/g) || [replyText];
      const encoder = new TextEncoder();

      return new ReadableStream({
        async start(controller) {
          for (const chunk of chunks) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ response: chunk })}\n\n`));
            await new Promise((r) => setTimeout(r, 14));
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        }
      });
    }
  }
};

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = `http://${req.headers.host || `localhost:${PORT}`}${req.url || '/'}`;
    const bodyChunks = [];
    for await (const chunk of req) {
      bodyChunks.push(chunk);
    }
    const rawBody = Buffer.concat(bodyChunks);

    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (Array.isArray(v)) {
        v.forEach((item) => headers.append(k, item));
      } else if (v !== undefined) {
        headers.set(k, v);
      }
    }

    const webRequest = new Request(reqUrl, {
      method: req.method,
      headers,
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : rawBody
    });

    const waitUntilPromises = [];
    const ctx = {
      waitUntil(promise) {
        waitUntilPromises.push(Promise.resolve(promise).catch(() => {}));
      }
    };

    const webResponse = await worker.fetch(webRequest, mockEnv, ctx);

    const respHeaders = {};
    webResponse.headers.forEach((value, key) => {
      respHeaders[key] = value;
    });
    res.writeHead(webResponse.status, respHeaders);

    if (!webResponse.body) {
      res.end();
      return;
    }

    const reader = webResponse.body.getReader();
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
    res.end();
    await Promise.allSettled(waitUntilPromises);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Afyalishe Chat API dev harness listening on http://127.0.0.1:${PORT}`);
});
