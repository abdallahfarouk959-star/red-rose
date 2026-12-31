const $ = selector => document.querySelector(selector);
const viewer = $('#rose-viewer');
const dialog = $('dialog');
const note = $('#note');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const notes = [note.textContent, 'كان نفسي أديهالك بإيدي.', 'ضحكتي؟ طب كده أنا اتبسطت.', 'بحبّك يا منّة.'];
let index = 0;
let rose;
let lastTap = -Infinity;

function touched() {
  if (performance.now() - lastTap < 600) return;
  lastTap = performance.now();
  $('.hint').hidden = true;
  note.textContent = notes[++index % notes.length];
  if (reducedMotion) return;
  note.animate([{opacity:0,transform:'translateY(5px)'}, {opacity:1,transform:'none'}], {duration:550});
  if (!rose) $('.poster').animate([{scale:1},{scale:1.08},{scale:1}],{duration:1000});
  for (let i = 0; i < 8; i++) {
    const flake = document.createElement('i');
    const x = (Math.random() - .5) * Math.min(innerWidth,600);
    flake.className = 'drift';
    $('.scene').append(flake);
    const motion = flake.animate([
      {transform:'translate(0,0) scale(.2)', opacity:0},
      {transform:'translate('+ x*.85 +'px,-45px) rotate(80deg)', opacity:.88, offset:.25},
      {transform:'translate('+ x +'px,38svh) rotate(310deg) rotateX(155deg)', opacity:0}
    ], {duration:2100 + Math.random()*1300,delay:i*70,easing:'ease-out'});
    motion.onfinish = () => flake.remove();
  }
}

viewer.addEventListener('keydown', event => {
  if (['Enter',' '].includes(event.key)) {
    event.preventDefault();
    if (!event.repeat) { rose?.bloom(); touched(); }
  }
});
viewer.addEventListener('click', event => { if (!rose || !event.detail || event.target === viewer) { rose?.bloom(); touched(); } });
function fallback() {
  viewer.classList.remove('ready');
  rose?.dispose();
  rose = null;
  viewer.querySelector('canvas')?.remove();
  viewer.setAttribute('aria-label','المسي الوردة عشان تقري كلمة مني');
}

async function startRose() {
  try {
    const {initRose} = await import('./rose.js');
    rose = initRose(viewer, {
      reducedMotion,
      onReady: () => { if (rose) viewer.classList.add('ready'); },
      onInteraction: ({type}) => { if (type === 'bloom') touched(); }
    });
    rose.pause(dialog.open);
    rose.renderer.domElement.addEventListener('webglcontextlost', fallback, {once:true});
  } catch { fallback(); }
}
startRose();

$('#open-letter').onclick = () => {
  dialog.showModal();
  dialog.scrollTop = 0;
  rose?.pause(true);
};
$('#close-letter').onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
dialog.onclose = () => rose?.pause(false);
const zoom = $('#expand');
zoom.onclick = () => {
  const expanded = $('main').classList.toggle('zoom');
  zoom.setAttribute('aria-pressed', expanded);
  zoom.title = expanded ? 'تصغير الوردة' : 'تكبير الوردة';
  zoom.setAttribute('aria-label', zoom.title);
};
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('main.zoom')) zoom.click(); });
let timer;
$('#share').onclick = async () => {
  const url = location.origin + location.pathname;
  const status = $('.status');
  try {
    if (navigator.share) return await navigator.share({title: document.title, url});
    await navigator.clipboard.writeText(url);
    status.textContent = 'اتنسخ لينك الوردة';
  } catch (error) {
    if (error.name === 'AbortError') return;
    status.textContent = url;
  }
  clearTimeout(timer);
  timer = setTimeout(() => status.textContent = '', 4500);
};
window.addEventListener('pagehide', event => { if (!event.persisted) rose?.dispose(); });
