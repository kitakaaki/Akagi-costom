(() => {
  const TENHOU_HOST_PATTERN = /(^|\.)tenhou\.net$/i;
  const IS_TENHOU = TENHOU_HOST_PATTERN.test(window.location.hostname);
  const PANEL_ID = 'akagi-browser-overlay';
  const STYLE_ID = 'akagi-browser-overlay-style';
  const POLL_INTERVAL_MS = 650;
  const BADGE_ID = 'akagi-browser-overlay-badge';

  const styleText = `
    #${PANEL_ID} {
      position: fixed;
      top: 16px;
      right: 16px;
      width: 320px;
      z-index: 2147483647;
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 14px;
      background: linear-gradient(180deg, rgba(16, 18, 24, 0.95), rgba(10, 12, 18, 0.92));
      color: #f4f7fb;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
      backdrop-filter: blur(10px);
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      overflow: hidden;
      user-select: none;
    }

    #${BADGE_ID} {
      position: fixed;
      top: 16px;
      left: 16px;
      z-index: 2147483647;
      padding: 8px 12px;
      border-radius: 999px;
      background: rgba(18, 20, 26, 0.95);
      border: 1px solid rgba(121, 255, 173, 0.45);
      color: #d7ffe6;
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.38);
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.03em;
      pointer-events: none;
    }

    #${BADGE_ID}.akagi-badge-idle {
      border-color: rgba(255, 205, 121, 0.45);
      color: #ffe7c2;
    }

    #${PANEL_ID} .akagi-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 12px 8px;
      background: linear-gradient(90deg, rgba(122, 92, 255, 0.22), rgba(76, 205, 196, 0.12));
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }

    #${PANEL_ID} .akagi-title {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    #${PANEL_ID} .akagi-status {
      font-size: 11px;
      opacity: 0.8;
    }

    #${PANEL_ID} .akagi-body {
      padding: 12px;
      display: grid;
      gap: 10px;
    }

    #${PANEL_ID} .akagi-main {
      display: grid;
      gap: 6px;
      padding: 10px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.04);
    }

    #${PANEL_ID} .akagi-label {
      font-size: 11px;
      opacity: 0.7;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    #${PANEL_ID} .akagi-action {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 20px;
      line-height: 1.1;
      font-weight: 800;
    }

    #${PANEL_ID} .akagi-action-name {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    #${PANEL_ID} .akagi-score {
      font-size: 13px;
      opacity: 0.95;
    }

    #${PANEL_ID} .akagi-list {
      display: grid;
      gap: 6px;
    }

    #${PANEL_ID} .akagi-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 8px 10px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.03);
      font-size: 13px;
    }

    #${PANEL_ID} .akagi-item-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    #${PANEL_ID} .akagi-item-score {
      font-variant-numeric: tabular-nums;
      opacity: 0.82;
      flex: 0 0 auto;
    }

    #${PANEL_ID} .akagi-foot {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      font-size: 11px;
      opacity: 0.72;
      padding-top: 2px;
    }
  `;

  function ensurePanel() {
    let panel = document.getElementById(PANEL_ID);
    if (panel) {
      return panel;
    }

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = styleText;
    document.documentElement.appendChild(style);

    panel = document.createElement('div');
    panel.id = PANEL_ID;
    panel.innerHTML = `
      <div class="akagi-header">
        <div class="akagi-title">Akagi Suggestion</div>
        <div class="akagi-status" data-akagi-status>Connecting...</div>
      </div>
      <div class="akagi-body">
        <div class="akagi-main">
          <div class="akagi-label">Best action</div>
          <div class="akagi-action">
            <span data-akagi-action-tile>?</span>
            <span class="akagi-action-name" data-akagi-action-name>Waiting</span>
          </div>
          <div class="akagi-score" data-akagi-action-score>Score: --</div>
        </div>
        <div>
          <div class="akagi-label" style="margin-bottom: 6px;">Top suggestions</div>
          <div class="akagi-list" data-akagi-list></div>
        </div>
        <div class="akagi-foot">
          <span data-akagi-foot-left>Akagi overlay</span>
          <span data-akagi-foot-right>Local only</span>
        </div>
      </div>
    `;
    document.documentElement.appendChild(panel);
    return panel;
  }

  function ensureBadge() {
    let badge = document.getElementById(BADGE_ID);
    if (badge) {
      return badge;
    }

    badge = document.createElement('div');
    badge.id = BADGE_ID;
    badge.textContent = IS_TENHOU ? 'Akagi extension active (Tenhou)' : `Akagi extension active (not Tenhou: ${window.location.hostname})`;
    if (!IS_TENHOU) {
      badge.classList.add('akagi-badge-idle');
    }
    document.documentElement.appendChild(badge);
    return badge;
  }

  function setText(selector, value, root = document) {
    const node = root.querySelector(selector);
    if (node) {
      node.textContent = value;
    }
  }

  function renderSuggestion(payload) {
    const panel = ensurePanel();
    const statusNode = panel.querySelector('[data-akagi-status]');
    const actionTileNode = panel.querySelector('[data-akagi-action-tile]');
    const actionNameNode = panel.querySelector('[data-akagi-action-name]');
    const actionScoreNode = panel.querySelector('[data-akagi-action-score]');
    const listNode = panel.querySelector('[data-akagi-list]');
    const footLeftNode = panel.querySelector('[data-akagi-foot-left]');
    const footRightNode = panel.querySelector('[data-akagi-foot-right]');

    if (!payload || payload.status !== 'ok') {
      statusNode.textContent = payload && payload.error ? 'Disconnected' : 'Waiting';
      actionTileNode.textContent = '?';
      actionNameNode.textContent = 'No suggestion';
      actionScoreNode.textContent = 'Score: --';
      listNode.innerHTML = '<div class="akagi-item"><span class="akagi-item-name">No live suggestion yet</span><span class="akagi-item-score">--</span></div>';
      footLeftNode.textContent = 'Start Akagi MITM';
      footRightNode.textContent = 'Refresh if needed';
      return;
    }

    const suggestion = payload.suggestion || {};
    const recommendations = Array.isArray(payload.recommendations) ? payload.recommendations : [];

    statusNode.textContent = payload.state || 'Live';
    actionTileNode.textContent = suggestion.tile_display || suggestion.tile || '?';
    actionNameNode.textContent = suggestion.action || 'Unknown';
    actionScoreNode.textContent = suggestion.score != null ? `Score: ${Number(suggestion.score).toFixed(2)}%` : 'Score: --';
    footLeftNode.textContent = `Updated ${payload.updated_at ? new Date(payload.updated_at * 1000).toLocaleTimeString() : ''}`;
    footRightNode.textContent = `Port ${payload.port || '17881'}`;

    if (recommendations.length === 0) {
      listNode.innerHTML = '<div class="akagi-item"><span class="akagi-item-name">No recommendation data</span><span class="akagi-item-score">--</span></div>';
      return;
    }

    listNode.innerHTML = recommendations.slice(0, 3).map((item, index) => {
      const name = item.display || item.name || item.action || '?';
      const score = item.score != null ? `${Number(item.score).toFixed(2)}%` : '--';
      return `
        <div class="akagi-item">
          <span class="akagi-item-name">${index + 1}. ${name}</span>
          <span class="akagi-item-score">${score}</span>
        </div>
      `;
    }).join('');
  }

  function poll() {
    chrome.runtime.sendMessage({ type: 'getSuggestion' }, (response) => {
      if (chrome.runtime.lastError) {
        renderSuggestion({ status: 'error', error: chrome.runtime.lastError.message });
        return;
      }

      if (response && response.ok) {
        renderSuggestion(response.payload);
      } else {
        renderSuggestion({ status: 'error', error: response ? response.error : 'No response' });
      }
    });
  }

  ensureBadge();
  if (!IS_TENHOU) {
    return;
  }
  ensurePanel();
  poll();
  setInterval(poll, POLL_INTERVAL_MS);
})();
