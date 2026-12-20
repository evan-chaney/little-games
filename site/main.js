// Renders the game list from games/games.json.
// To add a game: put its prebuilt static files in games/<id>/ and add an
// entry to games/games.json. Nothing else needs to change.

const list = document.getElementById('games');

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value);
  }
  for (const child of children) node.append(child);
  return node;
}

function card(game) {
  const thumb = game.thumbnail
    ? el('img', { class: 'thumb', src: game.thumbnail, alt: '', loading: 'lazy', width: '512', height: '352' })
    : el('div', { class: 'thumb thumb-empty', 'aria-hidden': 'true', text: game.title.slice(0, 1) });
  const tags = el(
    'ul',
    { class: 'tags', 'aria-label': 'Tags' },
    (game.tags ?? []).map((t) => el('li', { text: t })),
  );
  const body = el('div', { class: 'card-body' }, [
    el('h2', { text: game.title }),
    el('p', { text: game.description ?? '' }),
    tags,
    el('span', { class: 'play', 'aria-hidden': 'true', text: 'Play ▸' }),
  ]);
  const link = el('a', { class: 'card', href: game.path }, [thumb, body]);
  return el('li', {}, [link]);
}

async function load() {
  try {
    const res = await fetch('games/games.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { games } = await res.json();
    list.replaceChildren(...games.filter((g) => !g.hidden).map(card));
    if (games.length === 0) list.replaceChildren(el('li', { class: 'status', text: 'No games yet.' }));
  } catch (err) {
    console.error(err);
    list.replaceChildren(
      el('li', {
        class: 'status',
        text: 'Could not load the game list. If you opened this file directly, serve the folder over HTTP instead.',
      }),
    );
  }
}

load();
