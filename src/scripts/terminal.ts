/**
 * The fake shell.
 *
 * Everything it can show — every section and every post — is already in the DOM
 * at build time. This script only types, lights keys, and toggles `.is-open`.
 * With JS off the folders and post links are plain <a> elements pointing at
 * /<section> and /posts/<id>, which still work.
 */

const PROMPT = 'sanial-sh:sanial_root$';
const TYPE_MIN = 38;   // ms per character, plus jitter
const TYPE_JITTER = 45;

const term = document.getElementById('term');
const files = document.getElementById('files');
const keyboard = document.getElementById('keyboard');
const headState = document.getElementById('head-state');
const endBtn = document.getElementById('end');

if (term && files && keyboard) {
  type Line = { text: string; cls?: string };

  /** Every openable panel, keyed by the command that opens it. */
  const panels = new Map<string, HTMLElement>();
  document.querySelectorAll<HTMLElement>('[data-file]').forEach((el) => {
    panels.set(el.dataset.file!, el);
  });
  /** Top-level files only — posts live inside writing.log, so `ls` skips them. */
  const fileNames = [...panels.entries()]
    .filter(([, el]) => !el.dataset.parent)
    .map(([name]) => name);

  let log: Line[] = [];
  let buffer = '';
  let busy = false;
  let open: string | null = null;

  /* ---------- key lighting ---------- */
  const keyMap = new Map<string, HTMLElement>();
  keyboard.querySelectorAll<HTMLElement>('[data-k]').forEach((el) => {
    for (const ch of el.dataset.k!.split(' ')) if (ch) keyMap.set(ch, el);
  });

  function flash(ch: string) {
    const el = keyMap.get(ch.toLowerCase()) ?? keyMap.get(ch);
    if (!el) return;
    el.classList.add('hit');
    setTimeout(() => el.classList.remove('hit'), 110);
  }

  /* ---------- rendering ---------- */
  const esc = (s: string) =>
    s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);

  function render() {
    term!.innerHTML =
      log.map((l) => `<div class="${l.cls ?? ''}">${l.text}</div>`).join('') +
      `<div><span class="prompt">${PROMPT}</span><span class="cmd">${esc(buffer)}</span><span class="caret"></span></div>`;
    term!.scrollTop = term!.scrollHeight;
  }

  const say = (text: string, cls = 'sys') => { log.push({ text, cls }); render(); };

  /* ---------- stage ---------- */
  function openPanel(command: string, origin?: DOMRect, push = true) {
    const panel = panels.get(command);
    if (!panel) return;

    if (open) panels.get(open)?.classList.remove('is-open');

    if (origin) {
      const s = panel.getBoundingClientRect();
      panel.style.transformOrigin =
        `${origin.left + origin.width / 2 - s.left}px ${origin.top + origin.height / 2 - s.top}px`;
    } else {
      panel.style.transformOrigin = '50% 40%';
    }

    open = command;
    files!.classList.add('is-hidden');
    panel.scrollTop = 0;
    // reflow so the print-in animation restarts on every open
    void panel.offsetWidth;
    requestAnimationFrame(() => panel.classList.add('is-open'));
    if (headState) headState.textContent = command;
    if (push && panel.dataset.href) history.pushState({ command }, '', panel.dataset.href);
  }

  /** ESC / `back` steps out one level: post -> its section -> the folder grid. */
  function closePanel(push = true) {
    if (!open) return;
    const panel = panels.get(open)!;
    const parent = panel.dataset.parent;
    panel.classList.remove('is-open');
    open = null;

    if (parent && panels.has(parent)) {
      openPanel(parent, undefined, push);
      return;
    }
    files!.classList.remove('is-hidden');
    if (headState) headState.textContent = 'please select a file';
    if (push) history.pushState({}, '', '/');
  }

  /* ---------- commands ---------- */
  function run(line: string) {
    if (!line) return;
    const [cmd, ...rest] = line.split(/\s+/);
    const arg = rest.join(' ');

    switch (cmd.toLowerCase()) {
      case 'ls':
      case 'dir':
        say(fileNames.join('&nbsp;&nbsp;&nbsp;'));
        break;
      case 'cat':
      case 'open':
        if (panels.has(arg)) { say('reading ...'); openPanel(arg); }
        else say(`cat: ${esc(arg)}: no such file`, 'err');
        break;
      case 'back':
      case 'exit':
      case 'cd':
        closePanel();
        break;
      case 'clear':
        log = [];
        break;
      case 'whoami':
        say('sanial_root');
        break;
      case 'help':
        say('ls &nbsp;— list files');
        say('cat &lt;file&gt; &nbsp;— open a file');
        say('back &nbsp;— step back one level');
        say('clear &nbsp;— wipe the log');
        break;
      default:
        say(`sanial-sh: ${esc(cmd)}: command not found — try 'help'`, 'err');
    }
  }

  function submit() {
    const line = buffer.trim();
    log.push({ text: `<span class="prompt">${PROMPT}</span> <span class="cmd">${esc(buffer)}</span>` });
    buffer = '';
    run(line);
    render();
  }

  /* ---------- the machine types for you ---------- */
  function autoType(cmd: string, then: () => void) {
    busy = true;
    buffer = '';
    render();
    let i = 0;
    const step = () => {
      if (i < cmd.length) {
        const ch = cmd[i++];
        buffer += ch;
        flash(ch);
        render();
        setTimeout(step, TYPE_MIN + Math.random() * TYPE_JITTER);
      } else {
        setTimeout(() => {
          flash('\n');
          log.push({ text: `<span class="prompt">${PROMPT}</span> <span class="cmd">${esc(buffer)}</span>` });
          buffer = '';
          say('reading ...');
          busy = false;
          then();
        }, 260);
      }
    };
    step();
  }

  /* ---------- clicks: folders in the grid AND post links inside a panel ---------- */
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;

    const back = target.closest<HTMLElement>('[data-back]');
    if (back) { e.preventDefault(); if (!busy) closePanel(); return; }

    const link = target.closest<HTMLElement>('[data-open]');
    if (!link) return;
    e.preventDefault();                       // no JS? the href just works
    if (busy) return;
    const rect = link.getBoundingClientRect();
    autoType(`cat ${link.dataset.open}`, () => openPanel(link.dataset.open!, rect));
  });

  /* ---------- on-screen keyboard ---------- */
  keyboard.addEventListener('click', (e) => {
    const key = (e.target as HTMLElement).closest<HTMLElement>('[data-k]');
    if (!key || busy) return;
    const code = key.dataset.k!.split(' ')[0];
    key.classList.add('hit');
    setTimeout(() => key.classList.remove('hit'), 110);

    if (code === '\\n') submit();
    else if (code === '\\b') { buffer = buffer.slice(0, -1); render(); }
    else if (code === '\\e') closePanel();
    else if (code.length === 1) { buffer += code; render(); }
  });

  /* ---------- physical keyboard ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (busy) { e.preventDefault(); return; }

    if (e.key === 'Enter') { flash('\n'); submit(); e.preventDefault(); }
    else if (e.key === 'Backspace') { flash('\b'); buffer = buffer.slice(0, -1); render(); e.preventDefault(); }
    else if (e.key === 'Escape') { flash('\u001b'); closePanel(); }
    else if (e.key.length === 1) { buffer += e.key; flash(e.key); render(); e.preventDefault(); }
  });

  /* ---------- browser back button ---------- */
  addEventListener('popstate', (e) => {
    const command = (e.state as { command?: string } | null)?.command;
    if (command) openPanel(command, undefined, false);
    else if (open) {
      panels.get(open)?.classList.remove('is-open');
      open = null;
      files!.classList.remove('is-hidden');
      if (headState) headState.textContent = 'please select a file';
    }
  });

  endBtn?.addEventListener('click', () => {
    closePanel();
    log = [];
    say('program ended. reconnect to resume.');
  });

  /* ---------- boot ---------- */
  say(`Last login: ${new Date().toDateString()} on ttys002`);
  say("type 'help' or select a file");
  render();
}
