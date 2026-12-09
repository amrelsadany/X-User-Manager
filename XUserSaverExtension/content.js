// content.js - Bridge between the User Manager web app and this extension.
//
// A web page cannot create a browser window and fill it with tabs on its own,
// so the frontend posts a message to itself, this script (which only runs on the
// origins listed under "content_scripts" in manifest.json) picks it up, and
// forwards it to the background service worker, which owns chrome.windows.
//
// Protocol (all messages travel through window.postMessage on the same origin):
//   page      -> extension: { source: 'xum-page',      type: 'PING' | 'OPEN_URLS', requestId, urls? }
//   extension -> page:      { source: 'xum-extension', type: 'RESPONSE', requestId, ok, ... }

const PAGE_SOURCE = 'xum-page';
const EXTENSION_SOURCE = 'xum-extension';

window.addEventListener('message', (event) => {
  // Only accept messages the page sent to itself, never from iframes or other windows.
  if (event.source !== window || event.origin !== window.location.origin) return;

  const message = event.data;
  if (!message || message.source !== PAGE_SOURCE || typeof message.requestId !== 'string') return;

  const reply = (payload) => {
    window.postMessage(
      { source: EXTENSION_SOURCE, type: 'RESPONSE', requestId: message.requestId, ...payload },
      window.location.origin
    );
  };

  try {
    if (message.type === 'PING') {
      reply({ ok: true, version: chrome.runtime.getManifest().version });
      return;
    }

    if (message.type === 'OPEN_URLS') {
      chrome.runtime
        .sendMessage({ type: 'OPEN_URLS_IN_NEW_WINDOW', urls: message.urls })
        .then(reply)
        .catch((error) => reply({ ok: false, error: error.message }));
    }
  } catch (error) {
    // Typically "Extension context invalidated" after the extension was reloaded
    // while this page stayed open. Refreshing the page re-injects the script.
    reply({ ok: false, error: error.message });
  }
});
