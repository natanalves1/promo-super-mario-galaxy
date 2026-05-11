function initTrailers() {
  const card    = document.querySelector('.trailers-section__card');
  const player  = card && card.querySelector('.trailers-section__player');
  const playBtn = player && player.querySelector('.trailers-section__play');
  if (!card || !player || !playBtn) return;

  const URLS = [
    'https://www.youtube.com/embed/HRyy_FdyieU',
    'https://www.youtube.com/embed/enHgUCOY5Xw',
  ];

  const iframe  = player.querySelector('.trailers-section__embed iframe');
  const dots    = Array.from(card.querySelectorAll('.trailers-section__dot'));
  const nextBtn = card.querySelector('.trailers-section__next');
  let current   = 0;

  function goTo(index) {
    current = ((index % URLS.length) + URLS.length) % URLS.length;
    player.classList.remove('is-open');
    if (iframe) iframe.src = URLS[current];
    dots.forEach((d, i) => d.classList.toggle('trailers-section__dot--active', i === current));
  }

  playBtn.addEventListener('click', () => {
    player.classList.add('is-open');
    const embed = player.querySelector('.trailers-section__embed iframe');
    if (embed) embed.focus();
  });

  if (nextBtn) {
    nextBtn.addEventListener('click', () => goTo(current + 1));
  }

  dots.forEach((dot, i) => {
    dot.style.cursor = 'pointer';
    dot.addEventListener('click', () => goTo(i));
  });
}

document.addEventListener('DOMContentLoaded', initTrailers);
