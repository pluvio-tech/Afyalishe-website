/**
 * AFYALISHE WELLNESS - AI CHATBOT WIDGET
 * Responsive, accessible floating drawer with SSE streaming, safe markdown rendering,
 * sessionStorage persistence, and client/server limit alignment.
 */

(function () {
  'use strict';

  if (window.__AFYALISHE_CHAT_MOUNTED) return;
  window.__AFYALISHE_CHAT_MOUNTED = true;

  var STORAGE_KEY = 'afyalishe_chat_history_v1';
  var MAX_MESSAGES = 20;
  var MAX_CHARS = 1000;
  var DEFAULT_PROD_ENDPOINT = 'https://afyalishe-chat-api.pluviotech99.workers.dev/api/chat';
  var DEFAULT_DEV_ENDPOINT = 'http://localhost:8787/api/chat';
  var WHATSAPP_FALLBACK = 'https://wa.me/254759561657';

  var STARTER_PROMPTS = [
    'Which products support gut health?',
    'Where can I buy Afyalishe in Nairobi?',
    'How do delivery rates work in Kenya?'
  ];

  function resolveEndpoint() {
    if (typeof window.AFYALISHE_CHAT_API === 'string' && window.AFYALISHE_CHAT_API.trim()) {
      return window.AFYALISHE_CHAT_API.trim();
    }
    var host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return DEFAULT_DEV_ENDPOINT;
    }
    return DEFAULT_PROD_ENDPOINT;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isSafeHref(rawHref) {
    var href = String(rawHref || '').trim();
    if (/^https:\/\/[^\s]+$/i.test(href)) return true;
    if (/^(index|shop|product|about|where-to-buy|services|blog|contact|checkout|privacy-terms)\.html(\?[a-zA-Z0-9_=&%-]+)?$/i.test(href)) {
      return true;
    }
    return false;
  }

  function formatInlineMarkdown(escapedLine) {
    // Bold **text**
    var out = escapedLine.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    // Inline code `code`
    out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Markdown links [label](href)
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_m, label, url) {
      var cleanUrl = url.replace(/&amp;/g, '&');
      if (!isSafeHref(cleanUrl)) {
        return label;
      }
      var isExternal = /^https:\/\//i.test(cleanUrl);
      var attrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
      return '<a href="' + escapeHtml(cleanUrl) + '"' + attrs + '>' + label + '</a>';
    });
    return out;
  }

  function renderSafeMarkdown(rawText) {
    var escaped = escapeHtml(rawText || '');
    var lines = escaped.split(/\r?\n/);
    var html = [];
    var inList = false;

    for (var i = 0; i < lines.length; i += 1) {
      var line = lines[i].trim();
      if (!line) {
        if (inList) {
          html.push('</ul>');
          inList = false;
        }
        continue;
      }

      var bulletMatch = line.match(/^[-*]\s+(.+)$/);
      if (bulletMatch) {
        if (!inList) {
          html.push('<ul>');
          inList = true;
        }
        html.push('<li>' + formatInlineMarkdown(bulletMatch[1]) + '</li>');
      } else {
        if (inList) {
          html.push('</ul>');
          inList = false;
        }
        html.push('<p>' + formatInlineMarkdown(line) + '</p>');
      }
    }

    if (inList) {
      html.push('</ul>');
    }

    return html.join('');
  }

  function loadHistory() {
    try {
      var raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(function (m) {
          return m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim();
        })
        .slice(-MAX_MESSAGES);
    } catch (_e) {
      return [];
    }
  }

  function saveHistory(messages) {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-MAX_MESSAGES)));
    } catch (_e) {
      // Ignore storage quota / private mode failures gracefully
    }
  }

  function mountWidget() {
    if (!document.body) return;

    var root = document.createElement('div');
    root.className = 'afya-chat-root';
    root.innerHTML = [
      '<button type="button" class="afya-chat-launcher" id="afya-chat-toggle" aria-expanded="false" aria-controls="afya-chat-drawer" aria-label="Open Afyalishe assistant">',
      '  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
      '    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>',
      '  </svg>',
      '</button>',
      '<section class="afya-chat-drawer" id="afya-chat-drawer" role="dialog" aria-modal="false" aria-labelledby="afya-chat-title">',
      '  <header class="afya-chat-header">',
      '    <div class="afya-chat-header-info">',
      '      <div class="afya-chat-title" id="afya-chat-title" role="heading" aria-level="2">Afyalishe Wellness Support</div>',
      '      <p class="afya-chat-subtitle">Products, stockists &amp; Kenyan delivery</p>',
      '    </div>',
      '    <div class="afya-chat-header-actions">',
      '      <button type="button" class="afya-chat-icon-btn" id="afya-chat-reset" title="New conversation" aria-label="Reset conversation">',
      '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
      '          <polyline points="1 4 1 10 7 10"></polyline>',
      '          <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>',
      '        </svg>',
      '      </button>',
      '      <button type="button" class="afya-chat-icon-btn" id="afya-chat-close" title="Close chat" aria-label="Close chat">',
      '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
      '          <line x1="18" y1="6" x2="6" y2="18"></line>',
      '          <line x1="6" y1="6" x2="18" y2="18"></line>',
      '        </svg>',
      '      </button>',
      '    </div>',
      '  </header>',
      '  <div class="afya-chat-messages" id="afya-chat-messages" aria-live="polite"></div>',
      '  <footer class="afya-chat-footer">',
      '    <form class="afya-chat-form" id="afya-chat-form" novalidate>',
      '      <textarea class="afya-chat-input" id="afya-chat-input" rows="1" maxlength="1000" placeholder="Ask about products, stockists, or delivery..." aria-label="Chat message"></textarea>',
      '      <button type="submit" class="afya-chat-send-btn" id="afya-chat-send" aria-label="Send message">',
      '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
      '          <line x1="22" y1="2" x2="11" y2="13"></line>',
      '          <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>',
      '        </svg>',
      '      </button>',
      '    </form>',
      '    <div class="afya-chat-meta-bar">',
      '      <span id="afya-chat-status">Food as medicine · Nyeri, Kenya</span>',
      '      <span class="afya-chat-counts" id="afya-chat-counts">0/1000 · 0/20</span>',
      '    </div>',
      '  </footer>',
      '</section>'
    ].join('\n');

    document.body.appendChild(root);

    var toggleBtn = root.querySelector('#afya-chat-toggle');
    var drawer = root.querySelector('#afya-chat-drawer');
    var closeBtn = root.querySelector('#afya-chat-close');
    var resetBtn = root.querySelector('#afya-chat-reset');
    var feedEl = root.querySelector('#afya-chat-messages');
    var formEl = root.querySelector('#afya-chat-form');
    var inputEl = root.querySelector('#afya-chat-input');
    var sendBtn = root.querySelector('#afya-chat-send');
    var countsEl = root.querySelector('#afya-chat-counts');

    var messages = loadHistory();
    var isOpen = false;
    var isStreaming = false;
    var abortController = null;
    var activeError = null;
    var lastFailedPrompt = '';

    function updateMetaBar() {
      var charLen = inputEl.value.length;
      countsEl.textContent = charLen + '/' + MAX_CHARS + ' · ' + messages.length + '/' + MAX_MESSAGES;
      var atSessionCap = messages.length >= MAX_MESSAGES;
      inputEl.disabled = atSessionCap;
      if (atSessionCap) {
        inputEl.placeholder = 'Session limit reached (20 messages). Click reset above.';
      } else {
        inputEl.placeholder = 'Ask about products, stockists, or delivery...';
      }
      sendBtn.disabled = isStreaming || atSessionCap || !inputEl.value.trim();
    }

    function scrollToBottom() {
      feedEl.scrollTop = feedEl.scrollHeight;
    }

    function createWelcomeNode() {
      var wrap = document.createElement('div');
      wrap.className = 'afya-chat-welcome';

      var p = document.createElement('p');
      p.className = 'afya-chat-welcome-text';
      p.textContent =
        'Ask about our 11 natural functional foods, retail stockists across Kenya, suggested uses, or nationwide delivery rates.';
      wrap.appendChild(p);

      var startersWrap = document.createElement('div');
      startersWrap.className = 'afya-chat-starters';
      STARTER_PROMPTS.forEach(function (promptText) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'afya-chat-starter-btn';
        btn.textContent = promptText;
        btn.addEventListener('click', function () {
          sendMessage(promptText);
        });
        startersWrap.appendChild(btn);
      });
      wrap.appendChild(startersWrap);
      return wrap;
    }

    function createErrorNode(messageText) {
      var box = document.createElement('div');
      box.className = 'afya-chat-error';

      var msg = document.createElement('div');
      msg.textContent = messageText;
      box.appendChild(msg);

      var actions = document.createElement('div');
      actions.className = 'afya-chat-error-actions';

      if (lastFailedPrompt) {
        var retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'afya-chat-retry-btn';
        retryBtn.textContent = 'Retry';
        retryBtn.addEventListener('click', function () {
          var retryText = lastFailedPrompt;
          activeError = null;
          lastFailedPrompt = '';
          sendMessage(retryText, { isRetry: true });
        });
        actions.appendChild(retryBtn);
      }

      var waLink = document.createElement('a');
      waLink.href = WHATSAPP_FALLBACK;
      waLink.target = '_blank';
      waLink.rel = 'noopener noreferrer';
      waLink.className = 'afya-chat-wa-fallback';
      waLink.textContent = 'Chat on WhatsApp (+254 759 561657)';
      actions.appendChild(waLink);

      box.appendChild(actions);
      return box;
    }

    function renderMessages() {
      feedEl.innerHTML = '';

      if (messages.length === 0) {
        feedEl.appendChild(createWelcomeNode());
      } else {
        messages.forEach(function (msg, idx) {
          var item = document.createElement('div');
          item.className = 'afya-chat-msg afya-chat-msg--' + msg.role;

          var bubble = document.createElement('div');
          bubble.className = 'afya-chat-bubble';

          if (msg.role === 'assistant') {
            if (!msg.content && isStreaming && idx === messages.length - 1) {
              bubble.innerHTML = '<div class="afya-chat-typing" aria-label="Assistant is typing"><span></span><span></span><span></span></div>';
            } else {
              bubble.innerHTML = renderSafeMarkdown(msg.content);
            }
          } else {
            bubble.textContent = msg.content;
          }

          item.appendChild(bubble);
          feedEl.appendChild(item);
        });
      }

      if (activeError) {
        feedEl.appendChild(createErrorNode(activeError));
      }

      updateMetaBar();
      scrollToBottom();
    }

    function setOpen(nextOpen) {
      isOpen = Boolean(nextOpen);
      drawer.classList.toggle('is-open', isOpen);
      toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen) {
        window.setTimeout(function () {
          if (!inputEl.disabled) inputEl.focus();
        }, 60);
      } else {
        toggleBtn.focus();
      }
    }

    async function sendMessage(rawText, options) {
      var opts = options || {};
      var text = String(rawText || '').trim();
      if (!text || isStreaming) return;
      if (text.length > MAX_CHARS) {
        activeError = 'Please keep your message under ' + MAX_CHARS + ' characters.';
        renderMessages();
        return;
      }

      if (messages.length >= MAX_MESSAGES) {
        activeError = 'This session reached the 20-message limit. Click Reset above to start fresh.';
        renderMessages();
        return;
      }

      activeError = null;
      if (!opts.isRetry) {
        messages.push({ role: 'user', content: text });
      }
      if (messages.length >= MAX_MESSAGES) {
        // Reserve one slot for assistant if needed or cap gracefully
        messages = messages.slice(-MAX_MESSAGES);
      }

      var payloadMessages = messages.slice();
      var assistantEntry = { role: 'assistant', content: '' };
      messages.push(assistantEntry);
      if (messages.length > MAX_MESSAGES) {
        messages = messages.slice(-MAX_MESSAGES);
        assistantEntry = messages[messages.length - 1];
      }

      inputEl.value = '';
      inputEl.style.height = 'auto';
      isStreaming = true;
      renderMessages();

      abortController = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var endpoint = resolveEndpoint();

      try {
        var response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: payloadMessages }),
          signal: abortController ? abortController.signal : undefined
        });

        if (!response.ok) {
          var errMsg = 'Could not reach the assistant right now.';
          try {
            var errJson = await response.json();
            if (errJson && errJson.error) errMsg = errJson.error;
          } catch (_parseErr) {
            // keep default error text
          }
          throw new Error(errMsg);
        }

        if (!response.body || typeof response.body.getReader !== 'function') {
          throw new Error('Streaming is not supported in this browser.');
        }

        var reader = response.body.getReader();
        var decoder = new TextDecoder();
        var buffer = '';
        var bubbles = feedEl.querySelectorAll('.afya-chat-msg--assistant .afya-chat-bubble');
        var activeBubble = bubbles[bubbles.length - 1];

        while (true) {
          var chunk = await reader.read();
          if (chunk.done) break;
          buffer += decoder.decode(chunk.value, { stream: true });
          var lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || '';

          for (var i = 0; i < lines.length; i += 1) {
            var line = lines[i].trim();
            if (!line.startsWith('data:')) continue;
            var rawPayload = line.slice(5).trim();
            if (!rawPayload || rawPayload === '[DONE]') continue;

            try {
              var data = JSON.parse(rawPayload);
              if (typeof data.token === 'string') {
                assistantEntry.content += data.token;
                if (activeBubble) {
                  activeBubble.innerHTML = renderSafeMarkdown(assistantEntry.content);
                }
                scrollToBottom();
              } else if (data.error) {
                throw new Error(data.error);
              }
            } catch (jsonErr) {
              if (jsonErr instanceof Error && jsonErr.message && !jsonErr.message.includes('JSON')) {
                throw jsonErr;
              }
            }
          }
        }

        if (!assistantEntry.content.trim()) {
          assistantEntry.content =
            'I could not generate a complete answer just now. Please try again or reach us directly on [WhatsApp](' +
            WHATSAPP_FALLBACK +
            ').';
        }

        lastFailedPrompt = '';
        saveHistory(messages);
      } catch (err) {
        if (!assistantEntry.content.trim()) {
          messages = messages.filter(function (m) {
            return m !== assistantEntry;
          });
        }
        if (err && err.name === 'AbortError') {
          activeError = 'Response stopped.';
        } else {
          lastFailedPrompt = text;
          activeError = (err && err.message) || 'Connection interrupted. Please try again.';
        }
        saveHistory(messages);
      } finally {
        isStreaming = false;
        abortController = null;
        renderMessages();
      }
    }

    toggleBtn.addEventListener('click', function () {
      setOpen(!isOpen);
    });

    closeBtn.addEventListener('click', function () {
      if (abortController) abortController.abort();
      setOpen(false);
    });

    resetBtn.addEventListener('click', function () {
      if (abortController) abortController.abort();
      messages = [];
      activeError = null;
      lastFailedPrompt = '';
      saveHistory(messages);
      renderMessages();
    });

    formEl.addEventListener('submit', function (e) {
      e.preventDefault();
      sendMessage(inputEl.value);
    });

    inputEl.addEventListener('input', function () {
      inputEl.style.height = 'auto';
      inputEl.style.height = Math.min(inputEl.scrollHeight, 96) + 'px';
      updateMetaBar();
    });

    inputEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage(inputEl.value);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) {
        setOpen(false);
      }
    });

    renderMessages();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountWidget);
  } else {
    mountWidget();
  }
})();
