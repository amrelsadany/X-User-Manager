// utils/extensionBridge.js
//
// A web page can't open a new browser window full of tabs by itself, so this talks
// to the X User Saver browser extension. The extension's content script (content.js)
// listens for these window messages and its background worker calls
// chrome.windows.create({ url: [...] }).

const PAGE_SOURCE = "xum-page";
const EXTENSION_SOURCE = "xum-extension";

const PING_TIMEOUT_MS = 1500;
const OPEN_TIMEOUT_MS = 10000;

export const EXTENSION_NOT_FOUND = "EXTENSION_NOT_FOUND";

let requestCounter = 0;

const sendToExtension = (type, payload = {}, timeoutMs) =>
  new Promise((resolve, reject) => {
    const requestId = `xum-${Date.now()}-${requestCounter++}`;

    const cleanup = () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(timer);
    };

    const onMessage = (event) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const data = event.data;
      if (
        !data ||
        data.source !== EXTENSION_SOURCE ||
        data.type !== "RESPONSE" ||
        data.requestId !== requestId
      ) {
        return;
      }
      cleanup();
      resolve(data);
    };

    // No reply means no content script is listening, i.e. the extension is missing,
    // disabled, outdated, or this origin isn't in its manifest.
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(EXTENSION_NOT_FOUND));
    }, timeoutMs);

    window.addEventListener("message", onMessage);
    window.postMessage(
      { source: PAGE_SOURCE, type, requestId, ...payload },
      window.location.origin
    );
  });

/**
 * Open every URL as a tab in one new browser window.
 * Resolves with { opened, skipped }. Rejects with Error(EXTENSION_NOT_FOUND) when the
 * extension doesn't answer, or with an Error carrying the extension's message.
 */
export const openUrlsInNewWindow = async (urls) => {
  // Fail fast with a clear error before attempting the real request.
  await sendToExtension("PING", {}, PING_TIMEOUT_MS);

  const response = await sendToExtension("OPEN_URLS", { urls }, OPEN_TIMEOUT_MS);
  if (!response.ok) {
    throw new Error(response.error || "The extension could not open the window");
  }
  return { opened: response.opened, skipped: response.skipped };
};
