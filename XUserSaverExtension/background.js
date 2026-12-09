// background.js - Service worker that opens a list of URLs as tabs in a new window.

const MESSAGE_TYPE = 'OPEN_URLS_IN_NEW_WINDOW';

// Keep only well-formed http(s) URLs. Anything else (javascript:, file:, chrome:,
// garbage strings) is skipped rather than handed to the browser.
function sanitizeUrls(urls) {
  const valid = [];
  let skipped = 0;

  for (const candidate of urls) {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        valid.push(parsed.href);
        continue;
      }
    } catch {
      // fall through to skipped
    }
    skipped += 1;
  }

  return { valid, skipped };
}

async function openUrlsInNewWindow(urls) {
  if (!Array.isArray(urls)) {
    return { ok: false, error: 'Expected a list of URLs' };
  }

  const { valid, skipped } = sanitizeUrls(urls);
  if (valid.length === 0) {
    return { ok: false, error: 'No valid http(s) URLs to open' };
  }

  // One call creates the window with every URL as its own tab.
  await chrome.windows.create({ url: valid, focused: true });
  return { ok: true, opened: valid.length, skipped };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Only act on messages from this extension's own content script, which only
  // runs on the origins whitelisted in manifest.json. Other extensions and web
  // pages cannot reach this handler (no "externally_connectable" is declared).
  if (sender.id !== chrome.runtime.id || !sender.tab) return;
  if (!message || message.type !== MESSAGE_TYPE) return;

  openUrlsInNewWindow(message.urls)
    .then(sendResponse)
    .catch((error) => sendResponse({ ok: false, error: error.message }));

  return true; // keep the channel open for the async response
});
