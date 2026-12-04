// Comportamientos pequeños que necesitan JavaScript en el navegador, comunes a todas las páginas.

interface Tipo { label: string; bg: string; fg: string }
interface Forma { name: string; src: string; tag: string; types: Tipo[] }

// ---------- Megaevolución: ratón encima, toque en el círculo o foco con teclado ----------
function pintarTipos(card: HTMLElement, list: Tipo[]) {
  if (!list.length) return;
  card.classList.add('typed');
  card.style.setProperty('--t1', list[0].bg);
  card.style.setProperty('--t2', (list[1] || list[0]).bg);
  let row = card.querySelector<HTMLElement>('.types');
  if (!row) { row = document.createElement('div'); row.className = 'types'; card.append(row); }
  row.replaceChildren(...list.map((t) => { const x = document.createElement('span'); x.className = 'type'; x.textContent = t.label; x.style.background = t.bg; x.style.color = t.fg; return x; }));
}

document.querySelectorAll<HTMLElement>('.mon[data-mega]').forEach((card) => {
  const { forms, base } = JSON.parse(card.dataset.mega!) as { forms: Forma[]; base: Tipo[] };
  const frame = card.querySelector<HTMLElement>('.mega');
  if (!forms.length || !frame) return;
  const baseImg = frame.firstElementChild as HTMLElement, tag = frame.querySelector('.mega-tag')!;
  const alt = document.createElement('img');
  alt.className = 'mega-alt'; alt.alt = ''; alt.hidden = true;
  frame.insertBefore(alt, tag);
  let turn = 0, pointer = '';
  const show = (on: boolean) => {
    if (on === !alt.hidden) return;
    if (on) {
      const f = forms[turn++ % forms.length];
      // se mantiene la altura para que una fila de tipos más corta no saque la ficha de debajo del ratón
      card.style.minHeight = card.offsetHeight + 'px';
      pintarTipos(card, f.types);
      alt.src = f.src; tag.textContent = f.tag; frame.setAttribute('aria-label', 'Mostrando ' + f.name);
    } else {
      pintarTipos(card, base);
      card.style.minHeight = ''; tag.textContent = 'MEGA'; frame.setAttribute('aria-label', 'Ver la megaevolución');
    }
    alt.hidden = !on; baseImg.hidden = on; frame.classList.toggle('on', on);
  };
  frame.classList.add('swap'); frame.tabIndex = 0;
  frame.title = 'Pasa el ratón o toca para ver la megaevolución';
  frame.setAttribute('role', 'button'); frame.setAttribute('aria-label', 'Ver la megaevolución');
  card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(true); });
  card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') show(false); });
  frame.addEventListener('pointerdown', (e) => (pointer = e.pointerType));
  frame.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); if (pointer !== 'mouse') show(alt.hidden === true); });
  frame.addEventListener('focus', () => { if (frame.matches(':focus-visible')) show(true); });
  frame.addEventListener('blur', () => show(false));
  frame.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(alt.hidden === true); } });
});

// ---------- Copiar equipo y «Ver completo» ----------
document.addEventListener('click', async (ev) => {
  const btn = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-copiar],button[data-ver-completo]');
  if (!btn) return;
  const full = btn.parentElement!.parentElement!.querySelector<HTMLElement>(':scope > p.pre')!;
  if (btn.hasAttribute('data-ver-completo')) {
    full.hidden = !full.hidden;
    btn.textContent = full.hidden ? 'Ver completo' : 'Ocultar';
    return;
  }
  try {
    await navigator.clipboard.writeText(full.textContent || '');
    btn.textContent = 'Copiado';
  } catch {
    full.hidden = false;
    getSelection()?.selectAllChildren(full);
    btn.textContent = 'Selecciona y copia';
  }
});

// ---------- Ceremonia del Hall de la Fama ----------
document.querySelectorAll<HTMLElement>('.fame-stage').forEach((stage) => {
  stage.querySelectorAll<HTMLElement>('.mon').forEach((m, i) => m.style.setProperty('--n', String(i)));
});
document.addEventListener('click', (ev) => {
  const play = (ev.target as HTMLElement).closest('.fame-play');
  if (!play) return;
  const stage = play.nextElementSibling as HTMLElement;
  // en el Hall de la Fama el escenario está escondido hasta que se pulsa el botón por primera vez
  stage.hidden = false;
  play.textContent = '↻ Repetir ceremonia';
  stage.classList.remove('play');
  void stage.offsetWidth;
  stage.classList.add('play');
});

// ---------- Tarjetas que llevan a otra página al pulsarlas ----------
document.addEventListener('click', (ev) => {
  const t = ev.target as HTMLElement;
  const box = t.closest<HTMLElement>('[data-href]');
  if (box && !t.closest('a,button,summary,details')) location.href = box.dataset.href!;
});
