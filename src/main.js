import './style.css';
import { initRose } from './rose.js';

const heart = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.7 4.6a5.5 5.5 0 0 0-7.8 0l-.9.9-.9-.9a5.5 5.5 0 0 0-7.8 7.8L12 21l8.7-8.6a5.5 5.5 0 0 0 0-7.8Z" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/></svg>';
const flower = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 13.5c-7 0-8-6-4-7 0-5 7-5 7-1 5-1 7 5 3 7-1 3-4 4-6 1Zm0 0V22m0-4c-5 0-7-4-7-4 5-1 7 4 7 4Zm0 2c4 0 6-4 6-4-4 0-6 4-6 4Z" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 12c-4-2-3-6 0-5 3-2 5 2 0 5Z" stroke="currentColor" stroke-width="1.1"/></svg>';
const arrow = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const envelope = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.3"/><path d="m4 7 8 6 8-6" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';

document.querySelector('#app').innerHTML = `
  <div class="site-shell">
    <header class="site-header" dir="ltr">
      <a class="wordmark" href="#" aria-label="وردة لـ Menna">${flower}<span>a little <i>love</i></span></a>
      <div class="header-dedication"><span>حاجة صغيرة، بحب كبير</span>${heart}</div>
    </header>

    <main id="main">
      <section class="hero" aria-label="وردة حمرا مخصوص لـ Menna">
        <div class="dedication">
          <p class="eyebrow" dir="ltr"><span></span> JUST BECAUSE IT’S YOU</p>
          <h1 dir="ltr"><span class="dear">For you,</span><span class="name">Menna<span class="name-heart">${heart}</span></span></h1>
          <p class="arabic-title">كل الورد قليل عليكِ.</p>
          <p class="intro">عشان بتحبي الورد الأحمر،<br />وعشان أنا بحبّك… دي ليكِ.</p>
          <div class="actions">
            <button class="button button-primary" id="open-letter">${envelope}<span>عندي كلام ليكِ</span>${arrow}</button>
            <button class="button button-bloom" id="bloom" aria-label="خلّي الوردة تتفتح">${flower}<span>لمسة حب</span></button>
          </div>
          <p class="little-promise">وردة ما تدبلش… زي حبّي ليكِ.</p>
        </div>

        <div class="rose-composition">
          <div class="rose-halo" aria-hidden="true"></div>
          <span class="botanical-number" dir="ltr">R. 01</span>
          <div id="rose-viewer" class="rose-viewer" role="img" aria-label="وردة حمرا ثلاثية الأبعاد، اسحبي بإيدك عشان تلفّيها">
            <div class="rose-loading"><span></span><p>بنحضّر لكِ حاجة حلوة</p></div>
          </div>
          <div class="handwritten-note"><span>الوردة دي شبهك…<br />بتحلّي أي مكان.</span><svg viewBox="0 0 82 68" fill="none" aria-hidden="true"><path d="M73 5C78 44 40 60 10 47m0 0 6-6m-6 6 10 4" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg></div>
          <div class="viewer-bottom">
            <div class="viewer-hint"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 12V5a2 2 0 0 1 4 0v5-2a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v6c0 4-3 6-6 6-2 0-4-1-5-3l-5-6a2 2 0 0 1 3-2l3 3" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><path d="m3 4-2 2 2 2m18-4 2 2-2 2" stroke="currentColor" stroke-linecap="round"/></svg><span>لفّيها بإيدك، دي وردتك</span></div>
            <button class="expand-button" id="expand" aria-label="عرض الوردة بملء الشاشة"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg></button>
          </div>
          <p class="rose-caption" dir="ltr">ONE ROSE. <span>ALL MY LOVE.</span></p>
        </div>
      </section>
    </main>

    <footer class="site-footer" dir="ltr">
      <span class="footer-note">A flower for my favorite person.</span>
      <span class="footer-center">${heart}<span>مخصوص عشانك، يا منّة</span></span>
      <button id="share" class="share-button" aria-label="نسخ رابط الهدية">KEEP THIS LITTLE LOVE<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M14 4h6v6m0-6L10 14m0-9H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </footer>
  </div>
  <div class="floating-petals" id="petals" aria-hidden="true"></div>
  <div class="toast" role="status" aria-live="polite"></div>
  <dialog id="letter-dialog" class="letter-dialog" aria-labelledby="letter-title">
    <button class="close-letter" id="close-letter" aria-label="اقفلي الجواب"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>
    <div class="letter-stamp">${heart}</div>
    <p class="letter-eyebrow" dir="ltr">A NOTE FROM MY HEART</p>
    <h2 id="letter-title" dir="ltr">My dearest Menna,</h2>
    <div class="letter-body">
      <p>عارف إنك بتحبي الورد الأحمر،<br />فحبيت يبقى ليكِ وردة تفضّل معاكي دايمًا.</p>
      <p>كل مرة تفتحيها، افتكري إن فيه حد<br />بيبتسم لمجرد إنه افتكرك.</p>
      <p>وجودك في حياتي بيخلّي أبسط الحاجات أحلى.<br />ضحكتك، كلامك، وكل تفصيلة صغيرة فيكِ<br />ليها في قلبي حتّة لوحدها.</p>
      <p class="letter-love">بحبّك أوي يا منّة.<br />أكتر من كل الورد اللي في الدنيا.</p>
    </div>
    <div class="letter-signature"><span>ليكِ، بكل الحب</span>${heart}</div>
    <span class="letter-bottom" dir="ltr">YOU WILL ALWAYS BE MY FAVORITE.</span>
  </dialog>
`;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const viewer = document.querySelector('#rose-viewer');
let rose;
try {
  rose = initRose(viewer, {
    reducedMotion,
    onReady() { viewer.classList.add('ready'); },
    onInteraction() { document.querySelector('.viewer-hint').classList.add('has-interacted'); },
  });
} catch (error) {
  console.warn('The interactive rose could not start.', error);
  viewer.classList.add('ready', 'fallback');
  viewer.insertAdjacentHTML('beforeend', '<img class="fallback-rose" src="./rose-poster.webp" alt="وردتك الحمرا يا Menna" />');
  document.querySelector('.viewer-hint span').textContent = 'وردتك، بكل الحب';
}

let toastTimer;
function toast(message) {
  const el = document.querySelector('.toast');
  el.textContent = message;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3400);
}

function scatterPetals(count = 16) {
  if (reducedMotion) return;
  const layer = document.querySelector('#petals');
  for (let i = 0; i < count; i++) {
    const petal = document.createElement('i');
    petal.className = 'falling-petal';
    petal.style.cssText = `--x:${Math.random() * 100}vw;--drift:${(Math.random() - .5) * 240}px;--turn:${Math.random() * 900 - 450}deg;--delay:${Math.random() * 1.1}s;--duration:${4 + Math.random() * 3}s;--size:${10 + Math.random() * 15}px`;
    layer.append(petal);
    petal.addEventListener('animationend', () => petal.remove(), { once: true });
  }
}

const loveNotes = ['كل بتلة فيها بتقولك بحبّك ♥', 'ضحكتك أحلى من الورد يا منّة ♥', 'لو الورد بيتكلم، كان قال اسمك ♥', 'وردة واحدة، وحب مالوش آخر ♥'];
let loveIndex = 0;
let bloomBusy = false;
document.querySelector('#bloom').addEventListener('click', () => {
  if (bloomBusy) return;
  bloomBusy = true;
  rose?.bloom();
  scatterPetals();
  toast(loveNotes[loveIndex++ % loveNotes.length]);
  const button = document.querySelector('#bloom');
  button.classList.add('is-blooming');
  setTimeout(() => { bloomBusy = false; button.classList.remove('is-blooming'); }, 2500);
});

const dialog = document.querySelector('#letter-dialog');
document.querySelector('#open-letter').addEventListener('click', () => {
  dialog.showModal();
  document.body.classList.add('letter-open');
  scatterPetals(9);
});
document.querySelector('#close-letter').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => document.body.classList.remove('letter-open'));
dialog.addEventListener('click', (event) => {
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});

const composition = document.querySelector('.rose-composition');
document.querySelector('#expand').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) { await document.exitFullscreen(); return; }
    if (composition.classList.contains('is-expanded')) { composition.classList.remove('is-expanded'); return; }
    if (composition.requestFullscreen) { await composition.requestFullscreen(); }
    else { composition.classList.add('is-expanded'); }
  } catch { composition.classList.toggle('is-expanded'); }
});
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') composition.classList.remove('is-expanded'); });

document.querySelector('#share').addEventListener('click', async () => {
  const url = window.location.href.split('#')[0];
  try {
    if (navigator.share) await navigator.share({ title: 'A rose for Menna ♥', text: 'وردة حمرا، وكلام من القلب. دي ليكِ يا منّة ♥', url });
    else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); toast('اتنسخ رابط الهدية ♥'); }
    else toast('احفظي الصفحة عندك، وارجعي لوردتك في أي وقت ♥');
  } catch (error) { if (error.name !== 'AbortError') toast('احفظي رابط الصفحة، وارجعي لوردتك في أي وقت ♥'); }
});

window.addEventListener('pagehide', event => { if (!event.persisted) rose?.dispose?.(); });
