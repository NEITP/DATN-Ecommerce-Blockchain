'use strict';

const SWAGGER_HTML = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Eiser API — OpenAPI 3.0.3 / Swagger Explorer</title>
  <style>
    :root { --forest: #123e32; --accent: #137158; --paper: #f7f6f0; --line: #dce2db; --muted: #596962; }
    * { box-sizing: border-box; }
    body { margin: 0; font: 400 14px/1.5 'Segoe UI', Arial, sans-serif; background: var(--paper); color: var(--forest); }
    header { background: var(--forest); color: #fff; padding: 18px 28px; display: flex; flex-wrap: wrap; align-items: center; gap: 16px; justify-content: space-between; }
    header h1 { margin: 0; font-size: 20px; letter-spacing: -0.02em; }
    header a { color: #ffe0b7; font-weight: 600; text-decoration: none; }
    .bar { background: #fff; border-bottom: 1px solid var(--line); padding: 14px 28px; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; position: sticky; top: 0; z-index: 5; }
    .bar input, .bar select { padding: 8px 12px; border: 1px solid #b8c7bf; border-radius: 5px; font: inherit; }
    .bar input[type=search] { flex: 1 1 260px; }
    .bar input[type=password] { flex: 1 1 260px; }
    main { max-width: 1180px; margin: 24px auto; padding: 0 20px 60px; }
    .stats { color: var(--muted); margin-bottom: 16px; font-size: 13px; }
    .tag-group { margin-bottom: 24px; }
    .tag-group h2 { font-size: 17px; margin: 0 0 10px; border-bottom: 2px solid var(--line); padding-bottom: 6px; }
    .op { background: #fff; border: 1px solid var(--line); border-radius: 7px; margin-bottom: 8px; overflow: hidden; }
    .op-head { width: 100%; text-align: left; background: #fff; border: 0; padding: 10px 14px; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; cursor: pointer; font: inherit; }
    .op-head:hover { background: #f4f8f5; }
    .method { font-weight: 700; font-size: 12px; padding: 3px 9px; border-radius: 4px; min-width: 64px; text-align: center; color: #fff; }
    .m-get { background: #137158; } .m-post { background: #225ea8; } .m-put { background: #c57239; } .m-delete { background: #b5452e; }
    .path { font-family: Consolas, monospace; font-weight: 600; }
    .summary { color: var(--muted); margin-left: auto; font-size: 13px; }
    .op-body { border-top: 1px solid var(--line); padding: 14px; background: #fafbf8; display: none; }
    .op.open .op-body { display: block; }
    textarea { width: 100%; min-height: 74px; font-family: Consolas, monospace; font-size: 13px; padding: 8px; border: 1px solid #b8c7bf; border-radius: 4px; }
    .btn { background: var(--accent); color: #fff; border: 0; border-radius: 4px; padding: 7px 14px; font-weight: 600; cursor: pointer; }
    .btn:hover { background: var(--forest); }
    pre { background: #102a22; color: #e8f5ee; padding: 12px; border-radius: 5px; overflow-x: auto; font-size: 12px; max-height: 260px; }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>Eiser REST API — OpenAPI 3.0.3 / Swagger Explorer</h1>
      <small id="meta">Đang tải đặc tả OpenAPI...</small>
    </div>
    <a href="/api/docs/openapi.json" target="_blank" rel="noopener">Tải openapi.json ↗</a>
  </header>
  <section class="bar">
    <input id="q" type="search" placeholder="Tìm endpoint hoặc mô tả (vd: blockchain, order, recommend)..." aria-label="Tìm endpoint" />
    <select id="tagFilter" aria-label="Lọc theo nhóm"><option value="">Tất cả nhóm API</option></select>
    <input id="token" type="password" placeholder="Bearer JWT token (tùy chọn để Try it out)" aria-label="Bearer JWT" />
  </section>
  <main>
    <div id="stats" class="stats"></div>
    <div id="root"></div>
  </main>
  <script src="/api/docs/ui.js" defer></script>
</body>
</html>`;

const SWAGGER_UI_JS = `'use strict';
(async function initOpenApiExplorer() {
  const root = document.getElementById('root');
  const meta = document.getElementById('meta');
  const stats = document.getElementById('stats');
  const searchInput = document.getElementById('q');
  const tagSelect = document.getElementById('tagFilter');
  const tokenInput = document.getElementById('token');

  const res = await fetch('/api/docs/openapi.json');
  const spec = await res.json();
  meta.textContent = spec.info.title + ' v' + spec.info.version + ' · OpenAPI ' + spec.openapi;

  const entries = [];
  for (const [pathKey, methods] of Object.entries(spec.paths || {})) {
    for (const [method, op] of Object.entries(methods)) {
      entries.push({ path: pathKey, method: method.toLowerCase(), op, tag: (op.tags && op.tags[0]) || 'General' });
    }
  }

  const tags = Array.from(new Set(entries.map((e) => e.tag))).sort();
  for (const tag of tags) {
    const opt = document.createElement('option');
    opt.value = tag;
    opt.textContent = tag;
    tagSelect.appendChild(opt);
  }

  function render() {
    const q = (searchInput.value || '').trim().toLowerCase();
    const chosenTag = tagSelect.value;
    const filtered = entries.filter((item) => {
      if (chosenTag && item.tag !== chosenTag) return false;
      if (!q) return true;
      return (item.path + ' ' + item.method + ' ' + (item.op.summary || '') + ' ' + item.tag).toLowerCase().includes(q);
    });
    stats.textContent = 'Hiển thị ' + filtered.length + ' / ' + entries.length + ' endpoints.';
    root.innerHTML = '';

    const grouped = new Map();
    for (const item of filtered) {
      if (!grouped.has(item.tag)) grouped.set(item.tag, []);
      grouped.get(item.tag).push(item);
    }

    for (const [tag, list] of grouped.entries()) {
      const section = document.createElement('section');
      section.className = 'tag-group';
      const h2 = document.createElement('h2');
      h2.textContent = tag + ' (' + list.length + ')';
      section.appendChild(h2);

      for (const item of list) {
        const card = document.createElement('div');
        card.className = 'op';
        const head = document.createElement('button');
        head.type = 'button';
        head.className = 'op-head';
        head.innerHTML =
          '<span class="method m-' + item.method + '">' + item.method.toUpperCase() + '</span>' +
          '<span class="path"></span><span class="summary"></span>';
        head.querySelector('.path').textContent = item.path;
        head.querySelector('.summary').textContent = item.op.summary || '';

        const body = document.createElement('div');
        body.className = 'op-body';
        const desc = document.createElement('p');
        desc.textContent = (item.op.description || '').replace(/\\*\\*/g, '');
        body.appendChild(desc);

        const urlInput = document.createElement('input');
        urlInput.type = 'text';
        urlInput.style.cssText = 'width:100%;padding:7px 10px;margin-bottom:8px;font-family:Consolas,monospace;';
        urlInput.value = item.path;
        body.appendChild(urlInput);

        let payloadArea = null;
        if (['post', 'put', 'patch'].includes(item.method)) {
          payloadArea = document.createElement('textarea');
          payloadArea.value = '{}';
          body.appendChild(payloadArea);
        }

        const runBtn = document.createElement('button');
        runBtn.type = 'button';
        runBtn.className = 'btn';
        runBtn.style.marginTop = '8px';
        runBtn.textContent = 'Gửi thử yêu cầu (Try it out)';
        const out = document.createElement('pre');
        out.style.display = 'none';

        runBtn.addEventListener('click', async () => {
          const headers = { 'Content-Type': 'application/json' };
          const tk = (tokenInput.value || '').trim();
          if (tk) headers.Authorization = tk.startsWith('Bearer ') ? tk : 'Bearer ' + tk;
          const opts = { method: item.method.toUpperCase(), headers };
          if (payloadArea) opts.body = payloadArea.value;
          try {
            const r = await fetch(urlInput.value, opts);
            const text = await r.text();
            out.style.display = 'block';
            out.textContent = 'HTTP ' + r.status + '\\n' + text;
          } catch (err) {
            out.style.display = 'block';
            out.textContent = 'Error: ' + err.message;
          }
        });

        body.appendChild(runBtn);
        body.appendChild(out);
        head.addEventListener('click', () => card.classList.toggle('open'));
        card.appendChild(head);
        card.appendChild(body);
        section.appendChild(card);
      }
      root.appendChild(section);
    }
  }

  searchInput.addEventListener('input', render);
  tagSelect.addEventListener('change', render);
  render();
})();`;

module.exports = { SWAGGER_HTML, SWAGGER_UI_JS };
