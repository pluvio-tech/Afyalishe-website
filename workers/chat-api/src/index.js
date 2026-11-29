/**
 * AFYALISHE WELLNESS LTD - AI CHATBOT CLOUDFLARE WORKER (/api/chat)
 *
 * Zero-API-key default using Cloudflare Workers AI (env.AI binding).
 * Implements strict CORS, IP rate limiting, input/session validation,
 * deterministic tool context enrichment, and SSE streaming.
 */

import {
  AGENT_TOOLS,
  ALLOWED_ORIGINS,
  CHAT_LIMITS,
  MODEL_ID,
  SYSTEM_PROMPT,
  buildKnowledgeSummary,
  runMatchedTools
} from '../../../src/config/chatbot-prompt.js';

const LOCAL_ORIGIN_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

function isOriginAllowed(origin) {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  return LOCAL_ORIGIN_RE.test(origin);
}

function buildCorsHeaders(origin) {
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin'
  };
  if (origin && isOriginAllowed(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResponse(payload, status = 200, origin = null, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
      ...buildCorsHeaders(origin),
      ...extraHeaders
    }
  });
}

async function sha256Hex(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function checkRateLimit(request, env) {
  const clientIp =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'local-dev';

  if (typeof env?.__LOCAL_RATE_LIMITER === 'function') {
    return env.__LOCAL_RATE_LIMITER(clientIp, CHAT_LIMITS);
  }

  if (typeof caches === 'undefined' || !caches.default) {
    return { allowed: true, remaining: CHAT_LIMITS.rateLimitMaxRequests, retryAfter: 0 };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const windowBucket = Math.floor(nowSec / CHAT_LIMITS.rateLimitWindowSec);
  const ipHash = await sha256Hex(clientIp);
  const cacheUrl = `https://rate-limit.afyalishe.internal/v1/${ipHash}/${windowBucket}`;
  const cacheKey = new Request(cacheUrl, { method: 'GET' });
  const cache = caches.default;

  let count = 0;
  const cached = await cache.match(cacheKey);
  if (cached) {
    try {
      const data = await cached.json();
      count = Number(data?.count) || 0;
    } catch {
      count = 0;
    }
  }

  const retryAfter =
    CHAT_LIMITS.rateLimitWindowSec - (nowSec % CHAT_LIMITS.rateLimitWindowSec) || CHAT_LIMITS.rateLimitWindowSec;

  if (count >= CHAT_LIMITS.rateLimitMaxRequests) {
    return { allowed: false, remaining: 0, retryAfter };
  }

  const nextCount = count + 1;
  const putResp = new Response(JSON.stringify({ count: nextCount }), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${retryAfter}`
    }
  });
  await cache.put(cacheKey, putResp);

  return {
    allowed: true,
    remaining: Math.max(0, CHAT_LIMITS.rateLimitMaxRequests - nextCount),
    retryAfter
  };
}

function validateAndSanitizeMessages(body) {
  if (!body || typeof body !== 'object' || !Array.isArray(body.messages)) {
    return { error: 'Request JSON must contain a messages array.' };
  }
  if (body.messages.length === 0) {
    return { error: 'messages array cannot be empty.' };
  }
  if (body.messages.length > CHAT_LIMITS.maxMessagesPerSession) {
    return {
      error: `Session message limit exceeded (maximum ${CHAT_LIMITS.maxMessagesPerSession} messages per session).`
    };
  }

  const sanitized = [];
  for (let i = 0; i < body.messages.length; i += 1) {
    const msg = body.messages[i];
    if (!msg || (msg.role !== 'user' && msg.role !== 'assistant')) {
      return { error: `Message at index ${i} must have role "user" or "assistant".` };
    }
    if (typeof msg.content !== 'string') {
      return { error: `Message at index ${i} must have string content.` };
    }
    const trimmed = msg.content.trim();
    if (!trimmed) {
      return { error: `Message at index ${i} cannot be empty.` };
    }
    if (trimmed.length > CHAT_LIMITS.maxMessageChars) {
      return {
        error: `Message at index ${i} exceeds the ${CHAT_LIMITS.maxMessageChars}-character limit.`
      };
    }
    sanitized.push({ role: msg.role, content: trimmed });
  }

  const lastMessage = sanitized[sanitized.length - 1];
  if (lastMessage.role !== 'user') {
    return { error: 'The latest message must be from role "user".' };
  }

  return { messages: sanitized, lastUserMessage: lastMessage.content };
}

function extractTokenFromSseData(jsonText) {
  if (!jsonText || jsonText === '[DONE]') return null;
  try {
    const parsed = JSON.parse(jsonText);
    if (typeof parsed.response === 'string') return parsed.response;
    if (typeof parsed.token === 'string') return parsed.token;
    const choiceDelta = parsed?.choices?.[0]?.delta?.content;
    if (typeof choiceDelta === 'string') return choiceDelta;
    const choiceMsg = parsed?.choices?.[0]?.message?.content;
    if (typeof choiceMsg === 'string') return choiceMsg;
  } catch {
    return null;
  }
  return null;
}

function formatSseLine(eventName, dataObj) {
  const payload = typeof dataObj === 'string' ? dataObj : JSON.stringify(dataObj);
  if (eventName) {
    return `event: ${eventName}\ndata: ${payload}\n\n`;
  }
  return `data: ${payload}\n\n`;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const requestId = crypto.randomUUID();

    if (origin && !isOriginAllowed(origin)) {
      console.warn(JSON.stringify({ message: 'blocked origin', requestId, origin, path: url.pathname }));
      return jsonResponse({ error: 'CORS policy: Origin not allowed.', requestId }, 403, null);
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(origin)
      });
    }

    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/api/health')) {
      return jsonResponse(
        {
          status: 'ok',
          service: 'afyalishe-chat-api',
          model: env?.AI_MODEL || MODEL_ID,
          tools: AGENT_TOOLS.map((t) => ({ name: t.name, description: t.description })),
          limits: {
            maxMessagesPerSession: CHAT_LIMITS.maxMessagesPerSession,
            maxMessageChars: CHAT_LIMITS.maxMessageChars
          }
        },
        200,
        origin
      );
    }

    if (request.method !== 'POST' || url.pathname !== '/api/chat') {
      return jsonResponse({ error: 'Not found.', requestId }, 404, origin);
    }

    try {
      const rateStatus = await checkRateLimit(request, env);
      if (!rateStatus.allowed) {
        console.warn(JSON.stringify({ message: 'rate limit exceeded', requestId }));
        return jsonResponse(
          {
            error: 'Too many requests. Please wait a moment before sending another message.',
            requestId
          },
          429,
          origin,
          { 'Retry-After': String(rateStatus.retryAfter) }
        );
      }

      const contentLengthHeader = request.headers.get('Content-Length');
      if (contentLengthHeader && Number(contentLengthHeader) > CHAT_LIMITS.maxBodyBytes) {
        return jsonResponse({ error: 'Request payload too large.', requestId }, 413, origin);
      }

      const rawText = await request.text();
      if (new TextEncoder().encode(rawText).byteLength > CHAT_LIMITS.maxBodyBytes) {
        return jsonResponse({ error: 'Request payload too large.', requestId }, 413, origin);
      }

      let parsedBody;
      try {
        parsedBody = JSON.parse(rawText);
      } catch {
        return jsonResponse({ error: 'Invalid JSON request body.', requestId }, 400, origin);
      }

      const validation = validateAndSanitizeMessages(parsedBody);
      if (validation.error) {
        return jsonResponse({ error: validation.error, requestId }, 400, origin);
      }

      if (!env?.AI || typeof env.AI.run !== 'function') {
        console.error(JSON.stringify({ message: 'AI binding missing', requestId }));
        return jsonResponse({ error: 'AI service unavailable.', requestId }, 503, origin);
      }

      const toolResults = runMatchedTools(validation.lastUserMessage);
      const toolNames = toolResults.map((t) => t.tool);
      const systemMessages = [
        {
          role: 'system',
          content: `${SYSTEM_PROMPT}\n\n${buildKnowledgeSummary()}`
        }
      ];

      if (toolResults.length > 0) {
        systemMessages.push({
          role: 'system',
          content: `[Tool Context]\n${JSON.stringify(toolResults)}`
        });
      }

      const modelId = env?.AI_MODEL || MODEL_ID;
      console.log(
        JSON.stringify({
          message: 'chat request started',
          requestId,
          modelId,
          messageCount: validation.messages.length,
          toolsTriggered: toolNames
        })
      );

      const aiStream = await env.AI.run(modelId, {
        messages: [...systemMessages, ...validation.messages],
        max_tokens: 768,
        temperature: 0.35,
        stream: true
      });

      const encoder = new TextEncoder();
      const decoder = new TextDecoder();
      const { readable, writable } = new TransformStream();
      const writer = writable.getWriter();

      const pumpPromise = (async () => {
        try {
          await writer.write(encoder.encode(formatSseLine('meta', { requestId, tools: toolNames })));

          if (aiStream && typeof aiStream.getReader === 'function') {
            const reader = aiStream.getReader();
            let buffer = '';

            while (true) {
              const { value, done } = await reader.read();
              if (done) break;

              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split(/\r?\n/);
              buffer = lines.pop() ?? '';

              for (const rawLine of lines) {
                const line = rawLine.trim();
                if (!line.startsWith('data:')) continue;
                const dataPayload = line.slice(5).trim();
                if (dataPayload === '[DONE]') continue;
                const token = extractTokenFromSseData(dataPayload);
                if (token) {
                  await writer.write(encoder.encode(formatSseLine(null, { token })));
                }
              }
            }

            const trailing = buffer.trim();
            if (trailing.startsWith('data:')) {
              const dataPayload = trailing.slice(5).trim();
              const token = extractTokenFromSseData(dataPayload);
              if (token) {
                await writer.write(encoder.encode(formatSseLine(null, { token })));
              }
            }
          } else if (aiStream && typeof aiStream === 'object' && typeof aiStream.response === 'string') {
            await writer.write(encoder.encode(formatSseLine(null, { token: aiStream.response })));
          }

          await writer.write(encoder.encode('data: [DONE]\n\n'));
        } catch (streamErr) {
          console.error(
            JSON.stringify({
              message: 'stream processing error',
              requestId,
              error: streamErr instanceof Error ? streamErr.message : String(streamErr)
            })
          );
          await writer.write(
            encoder.encode(formatSseLine('error', { error: 'Stream interrupted. Please retry.' }))
          );
        } finally {
          await writer.close();
        }
      })();

      if (ctx && typeof ctx.waitUntil === 'function') {
        ctx.waitUntil(pumpPromise);
      }

      return new Response(readable, {
        status: 200,
        headers: {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'X-Content-Type-Options': 'nosniff',
          'X-RateLimit-Remaining': String(rateStatus.remaining),
          ...buildCorsHeaders(origin)
        }
      });
    } catch (err) {
      console.error(
        JSON.stringify({
          message: 'unhandled chat worker error',
          requestId,
          error: err instanceof Error ? err.message : String(err)
        })
      );
      return jsonResponse({ error: 'Unable to process chat request right now.', requestId }, 500, origin);
    }
  }
};
