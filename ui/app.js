'use strict';

const $ = id => document.getElementById(id);
function el(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

const icons = {
  panel: 'M3 4h18v16H3zM9 4v16',
  new: 'M12 4H4v16h16v-8M10 11l9-9 3 3-9 9-4 1z',
  models: 'M12 2l9 5-9 5-9-5zM3 7v10l9 5 9-5V7M12 12v10',
  settings: 'M3 6h18M3 12h18M3 18h18M9 4v4M15 10v4M7 16v4',
  chat: 'M6 20l-4 1 1.5-5A9.5 9.5 0 1 1 6 20z',
  code: 'M7 6l-6 6 6 6M17 6l6 6-6 6M15 3L9 21',
  x: 'M6 6l12 12M6 18L18 6',
  send: 'M12 20V4M5 11l7-7 7 7',
  folder: 'M2 6h7l2 3h11v11H2z'
};

function icon(name, size = 17) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', icons[name]);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', 1.65);
  path.setAttribute('stroke-linejoin', 'round');
  path.setAttribute('stroke-linecap', 'round');
  svg.append(path);
  return svg;
}
document.querySelectorAll('[data-icon]').forEach(node => node.prepend(icon(node.dataset.icon)));

async function request(action, params = {}) {
  const response = await fetch('/api/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Dusk': '1' },
    body: JSON.stringify(params)
  });
  const result = await response.json();
  if (!response.ok || result.error) throw new Error(result.error || 'Request failed.');
  return result;
}

const mobile = matchMedia('(max-width:720px)');
const closeNav = () => document.body.classList.add('collapsed');
$('openNav').onclick = () => document.body.classList.remove('collapsed');
$('closeNav').onclick = $('shade').onclick = closeNav;
if (mobile.matches) closeNav();
mobile.onchange = () => document.body.classList.toggle('collapsed', mobile.matches);
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());

let server = '', project = '', installed = [], catalog = [], connected = false, busy = false;
let current;
const threads = [];
const efforts = ['Low', 'Medium', 'High', 'Ultra'];
function showEffort() {
  const level = efforts[$('effort').value];
  $('effortLevel').textContent = level;
  $('effort').setAttribute('aria-valuetext', level);
}
$('effort').oninput = showEffort;
showEffort();

function fresh(code = false) {
  if (current && !current.messages.length) threads.splice(threads.indexOf(current), 1);
  threads.unshift({ code, messages: [], files: [], draft: '', views: [] });
  showThread(threads[0]);
}

function showThread(thread) {
  current = thread;
  if (mobile.matches) closeNav();
  $('messages').replaceChildren(...thread.views);
  $('prompt').value = thread.draft;
  $('error').textContent = '';
  $('history').replaceChildren();
  for (const entry of threads) {
    if (!entry.messages.length) continue;
    const item = el('button', entry.messages[0].content);
    item.title = item.textContent;
    item.dataset.lock = '';
    item.setAttribute('aria-pressed', entry === current);
    item.onclick = () => showThread(entry);
    $('history').append(item);
  }
  refresh();
  bottom();
}
function bottom() {
  $('log').scrollTop = $('log').scrollHeight;
}

function refresh() {
  const { code, files } = current;
  $('chat').setAttribute('aria-pressed', !code);
  $('code').setAttribute('aria-pressed', code);
  $('choose').hidden = !code;
  $('choose').textContent = files.length ? files.length + (files.length === 1 ? ' file' : ' files') : 'Choose files';
  $('choose').prepend(icon('folder'));
  $('choose').title = files.join('\n');
  $('prompt').placeholder = code ? 'Describe the change you want…' : 'Ask anything';
  $('welcome').hidden = !!current.messages.length;
  $('status').textContent = connected ? 'Connected' : busy ? 'Connecting…' : 'Offline';
  $('status').classList.toggle('online', connected);
  $('status').title = server;
  $('symbol').replaceChildren(icon(code ? 'code' : 'chat', 42));
  $('title').textContent = code ? 'What are we building?' : 'How can I help?';
  $('detail').textContent = !connected ? (busy ? 'Connecting to Ollama…' : 'Connect to your Ollama server to get started.')
    : !installed.length ? 'Pull your first model to get started.'
    : code ? (project ? 'Choose files from ' + project + ' to share with your model.' : 'Restart Dusk with a project folder to edit files.') : '';
  $('start').hidden = busy || (connected && installed.length > 0);
  $('start').textContent = connected ? 'Browse models' : 'Open settings';
  $('hint').textContent = code ? 'Review changes before applying them.' : 'History clears on reload or server change.';
  document.querySelectorAll('[data-lock]').forEach(b => b.disabled = busy);
  $('model').disabled = $('effort').disabled = busy || !installed.length;
  $('send').disabled = busy || !connected || !installed.length || !$('prompt').value.trim();
  $('prompt').readOnly = busy;
}
function lock(value) {
  busy = value;
  refresh();
}
function note(id, text, failure = false) {
  $(id).textContent = text;
  $(id).classList.toggle('failure', failure);
}
$('prompt').oninput = () => {
  current.draft = $('prompt').value;
  $('send').disabled = busy || !connected || !installed.length || !current.draft.trim();
};
$('newThread').onclick = () => fresh(current.code);
for (const mode of ['chat', 'code']) {
  $(mode).onclick = () => {
    if (current.code === (mode === 'code')) return;
    if (current.messages.length) fresh(mode === 'code');
    else {
      current.code = mode === 'code';
      refresh();
    }
  };
}
function openDialog(id) {
  if (mobile.matches) closeNav();
  $(id).showModal();
  if (id === 'settings') updateStatus();
}
$('status').onclick = $('settingsNav').onclick = () => openDialog('settings');
$('modelsNav').onclick = () => openDialog('models');
$('start').onclick = () => openDialog(connected ? 'models' : 'settings');

// Read local status independently of chat and Ollama. Only the button requests a new check.
let readingUpdates = false, updateTimer;
async function updateStatus(check = false) {
  if (readingUpdates) return;
  readingUpdates = true;
  clearTimeout(updateTimer);
  const button = $('checkUpdates');
  button.disabled = true;
  if (check) {
    $('updateNote').classList.remove('ready');
    note('updateNote', 'Checking for updates…');
  }
  try {
    const { version, status, available } = await request('updates', check ? { check: true } : {});
    const messages = {
      checking: 'Checking for updates…',
      current: 'Dusk is up to date.',
      offline: 'Couldn’t reach the update server. Check your connection and try again.',
      ready: `Dusk ${available} is ready. The update will load the next time you start Dusk.`,
      disabled: 'Automatic updates are turned off.',
      failed: 'The update failed. Your current version is unchanged.'
    };
    const ready = status === 'ready';
    $('version').textContent = 'v' + version;
    $('updateBadge').hidden = !ready;
    if (ready) $('openNav').setAttribute('aria-description', 'Update ready in Settings');
    else $('openNav').removeAttribute('aria-description');
    $('updateNote').classList.toggle('ready', ready);
    note('updateNote', messages[status], status === 'failed');
    button.disabled = status === 'checking' || status === 'disabled';
    if (status === 'checking') updateTimer = setTimeout(updateStatus, $('settings').open ? 2000 : 10000);
    else if (status !== 'disabled') updateTimer = setTimeout(updateStatus, 60000);
  } catch {
    $('updateNote').classList.remove('ready');
    note('updateNote', 'Couldn’t read the update status. Try again.', true);
    button.disabled = false;
  } finally {
    readingUpdates = false;
  }
}
$('checkUpdates').onclick = () => updateStatus(true);
updateStatus();

function models(list, preferred = $('model').value) {
  installed = list;
  $('model').replaceChildren(...list.map(name => new Option(name, name)));
  if (list.includes(preferred)) $('model').value = preferred;
  if (!list.length) $('model').append(new Option('No models', ''));
  $('installed').textContent = list.length ? '' : connected ? 'No models installed.' : 'Connect in Settings first.';
  $('catalog').replaceChildren();
  function row(target, name, description, label, handler) {
    const wrapper = el('div', '', 'row');
    const copy = el('div', name);
    if (description) copy.append(el('p', description));
    const action = el('button', label, 'secondary');
    action.dataset.lock = '';
    action.onclick = handler;
    wrapper.append(copy, action);
    $(target).append(wrapper);
  }
  for (const name of list) {
    row('installed', name, '', 'Use', () => {
      $('model').value = name;
      $('models').close();
      $('prompt').focus();
    });
  }
  for (const { name, description } of catalog) row('catalog', name, description, 'Pull', () => pull(name));
}

async function connect(address, initial = false) {
  if (busy && !initial) return;
  lock(true);
  note('connectionNote', 'Connecting…');
  try {
    const result = await request('connect', { server: address });
    if (server && server !== result.server) {
      threads.length = 0;
      current = null;
      fresh();
      note('pullNote', '');
    }
    server = result.server;
    $('address').value = server;
    connected = true;
    models(result.models);
    note('connectionNote', 'Connected to ' + server);
    $('error').textContent = '';
    if (!initial) $('settings').close();
  } catch (e) {
    connected = false;
    models([]);
    note('connectionNote', e.message, true);
  } finally {
    lock(false);
  }
}
$('connection').onsubmit = event => {
  event.preventDefault();
  connect($('address').value.trim());
};

async function pull(model) {
  if (busy) return;
  if (!connected) return note('pullNote', 'Connect in Settings first.', true);
  lock(true);
  note('pullNote', 'Pulling ' + model + '… Keep this tab open.');
  $('models').scrollTop = 0;
  try {
    const result = await request('pull', { model, server });
    models(result.models, result.models.find(name => !installed.includes(name)) || $('model').value);
    note('pullNote', 'Download complete. Choose Use next to an installed model.');
    $('source').value = '';
  } catch (e) {
    note('pullNote', e.message, true);
  } finally {
    lock(false);
  }
}
$('import').onsubmit = event => {
  event.preventDefault();
  pull($('source').value.trim());
};

$('choose').onclick = async () => {
  openDialog('picker');
  $('paths').textContent = 'Reading project…';
  $('count').textContent = '';
  $('done').disabled = true;
  $('search').value = '';
  $('search').focus();
  try {
    const { files } = await request('files');
    const selection = new Set(current.files.filter(path => files.includes(path)));
    const count = () => $('count').textContent = selection.size + ' of 8 selected';
    function filter() {
      const query = $('search').value.toLowerCase();
      const rows = files.filter(path => path.toLowerCase().includes(query)).map(path => {
        const label = el('label', path);
        const input = el('input');
        input.type = 'checkbox';
        input.checked = selection.has(path);
        input.onchange = () => {
          if (input.checked && selection.size === 8) input.checked = false;
          if (input.checked) selection.add(path);
          else selection.delete(path);
          count();
        };
        label.prepend(input);
        return label;
      });
      $('paths').replaceChildren(...rows);
      if (!rows.length) $('paths').textContent = query ? 'No matching files.' : 'No eligible files in ' + project;
    }
    $('search').oninput = filter;
    filter();
    count();
    $('done').disabled = false;
    $('done').onclick = () => {
      current.files = [...selection];
      $('picker').close();
      refresh();
      $('prompt').focus();
    };
  } catch (e) {
    $('paths').textContent = e.message;
  }
};

function proposal({ path, before, after, id }) {
  const review = el('details');
  const apply = el('button', 'Apply change', 'primary');
  const result = el('p');
  review.append(el('summary', path), el('div', 'Before', 'section'), el('pre', before),
    el('div', 'After', 'section'), el('pre', after), apply, result);
  apply.dataset.lock = '';
  apply.onclick = async () => {
    lock(true);
    try {
      await request('apply', { id, server });
      result.textContent = 'Applied to ' + path;
      apply.remove();
    } catch (e) {
      result.textContent = e.message;
      result.className = 'failure';
    } finally {
      lock(false);
    }
  };
  return review;
}

// Text nodes only. Neither server output nor project content is trusted HTML.
function answer(reply) {
  const article = el('article');
  const segments = reply.split(/^```[\w.+-]*[ \t]*\r?$/gm);
  segments.forEach((part, index) => article.append(index % 2 ? el('pre', part) : part));
  return article;
}

$('prompt').onkeydown = event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    if (!$('send').disabled) $('composer').requestSubmit();
  }
};
$('composer').onsubmit = async event => {
  event.preventDefault();
  if ($('send').disabled) return;
  const content = $('prompt').value.trim();
  const { messages, files, code, views } = current;
  const model = $('model').value;
  const effort = efforts[$('effort').value];
  lock(true);
  current.draft = '';
  messages.push({ role: 'user', content });
  views.push(el('article', content, 'user'));
  showThread(current);
  const pending = el('p', 'Waiting for ' + model + '…');
  $('messages').append(pending);
  bottom();
  try {
    const result = await request('chat', { server, model, effort, messages, code, files: code ? files : [] });
    messages.push({ role: 'assistant', content: result.reply });
    views.push(answer(result.reply), ...(result.edits || []).map(proposal));
    showThread(current);
  } catch (e) {
    messages.pop();
    views.pop();
    current.draft = content;
    showThread(current);
    $('error').textContent = e.message;
  } finally {
    lock(false);
    $('prompt').focus();
  }
};

async function start() {
  fresh();
  lock(true);
  try {
    const state = await request('state');
    server = state.server;
    project = state.project;
    catalog = state.catalog;
    $('project').textContent = project || 'No project selected';
    $('address').value = server;
    connected = state.models.length > 0;
    models(state.models);
    if (!connected) await connect(server, true);
    else lock(false);
  } catch (e) {
    $('error').textContent = 'Could not start Dusk. Check the terminal and reload. ' + e.message;
    lock(false);
  }
}
start();
