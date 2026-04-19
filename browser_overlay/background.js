const API_URL = 'http://127.0.0.1:17881/suggestion';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'getSuggestion') {
    return false;
  }

  fetch(API_URL, { cache: 'no-store' })
    .then(async (response) => {
      const payload = await response.json();
      sendResponse({ ok: true, payload });
    })
    .catch((error) => {
      sendResponse({ ok: false, error: String(error) });
    });

  return true;
});
