(() => {
  const root = document.querySelector('[data-campaign]');
  if (!root) return;

  const pieces = [
    { id: 'rvn-002', word: 'RIVANE', title: 'GREEN<br>TRIM POLO', kicker: 'THE RIVANE EDIT / 01', description: 'A sharp green polo, finished with a crisp contrast collar and sleeve trim.', background: 'showcase-scene-green.webp', product: 'showcase-green-cutout.webp', alt: 'Green Trim Polo' },
    { id: 'rvn-003', word: 'RIBBED', title: 'BLACK<br>RIBBED POLO', kicker: 'THE RIVANE EDIT / 02', description: 'A finely ribbed black polo with a cream collar — quiet contrast, strong presence.', background: 'showcase-scene-ribbed.webp', product: 'showcase-ribbed-cutout.webp', alt: 'Black Ribbed Polo' },
    { id: 'rvn-005', word: 'TEXTURE', title: 'BROWN<br>TEXTURED POLO', kicker: 'THE RIVANE EDIT / 03', description: 'Warm brown texture and a relaxed shape for everyday rotations.', background: 'showcase-scene-brown.webp', product: 'showcase-brown-cutout.webp', alt: 'Brown Textured Polo' },
    { id: 'rvn-001', word: 'CABLE', title: 'BLACK CABLE<br>ZIP POLO', kicker: 'THE RIVANE EDIT / 04', description: 'A refined cable knit with a clean half zip and sculpted collar.', background: 'showcase-scene-cable.webp', product: 'showcase-cable-cutout.webp', alt: 'Black Cable-Knit Zip Polo' },
    { id: 'rvn-004', word: 'QUARTER', title: 'BURGUNDY<br>QUARTER ZIP', kicker: 'THE RIVANE EDIT / 05', description: 'Deep burgundy, cream contrast sleeves and an easy quarter-zip finish.', background: 'showcase-scene-burgundy.webp', product: 'showcase-burgundy-cutout.webp', alt: 'Burgundy Quarter-Zip' }
  ];

  const select = key => root.querySelector(`[data-campaign-${key}]`);
  const product = select('product');
  const background = select('background');
  const title = select('title');
  const kicker = select('kicker');
  const description = select('description');
  const word = select('word');
  const count = select('count');
  const link = select('link');
  const section = root.closest('.hero--collection');
  let index = 0;
  const pending = [];
  let changing = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Only warm nearby slides after the first page load; don't compete with the hero.
  const imageCache = new Map();
  function prepare(i) {
    if (!imageCache.has(i)) {
      const ready = Promise.all([pieces[i].background, pieces[i].product].map(file => {
        const image = new Image();
        image.fetchPriority = 'low';
        image.src = `assets/${file}`;
        return image.decode().catch(() => {});
      }));
      imageCache.set(i, ready);
    }
    return imageCache.get(i);
  }
  function warmNeighbours(i) {
    const run = () => { prepare((i + 1) % pieces.length); prepare((i + pieces.length - 1) % pieces.length); };
    if ('requestIdleCallback' in window) requestIdleCallback(run, {timeout: 2500});
    else setTimeout(run, 500);
  }
  if (document.readyState === 'complete') warmNeighbours(index);
  else window.addEventListener('load', () => warmNeighbours(index), {once:true});

  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

  async function step(direction) {
    pending.push(direction);
    if (changing) return;
    changing = true;
    try {
      while (pending.length) {
        const dir = pending.shift();
        index = (index + dir + pieces.length) % pieces.length;
        const piece = pieces[index];
        const ready = prepare(index);
        if (!reducedMotion.matches) {
          section.style.setProperty('--slide-direction', dir);
          section.classList.add('is-changing');
          await delay(120);
        }
        await Promise.race([ready, delay(1500)]);
        background.src = `assets/${piece.background}`;
        product.src = `assets/${piece.product}`;
        product.alt = piece.alt;
        word.textContent = piece.word;
        title.innerHTML = piece.title;
        kicker.textContent = piece.kicker;
        description.textContent = piece.description;
        count.textContent = `${String(index + 1).padStart(2, '0')} / ${String(pieces.length).padStart(2, '0')}`;
        link.href = `product.html?id=${encodeURIComponent(piece.id)}`;
        section.classList.remove('is-changing');
        warmNeighbours(index);
        if (!reducedMotion.matches) await delay(pending.length ? 100 : 180);
      }
    } finally {
      changing = false;
      section.classList.remove('is-changing');
    }
  }

  const scene = select('scene');
  const cursor = select('cursor');
  scene.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const interactive = event.target.closest('a, button');
    scene.classList.toggle('has-custom-cursor', !interactive);
    if (interactive) return;
    const bounds = scene.getBoundingClientRect();
    cursor.style.setProperty('--cursor-x', `${event.clientX - bounds.left}px`);
    cursor.style.setProperty('--cursor-y', `${event.clientY - bounds.top}px`);
  });
  scene.addEventListener('pointerleave', () => scene.classList.remove('has-custom-cursor'));
  window.RivaneGestures(scene, step);
  scene.addEventListener('keydown', event => {
    if (event.target !== scene || event.ctrlKey || event.metaKey || event.altKey ||
        !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) step(event.key === 'ArrowRight' ? 1 : -1);
  });
})();
