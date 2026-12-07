/* demo-mode.js — «ознакомительный режим» сайта.
 *
 * Пока бизнес не открыт, сайт работает как витрина: цены, корзина и оплата
 * спрятаны, сверху плашка «услуги пока не предоставляются», а форма связи
 * (bots.html#lead → Telegram) работает.
 *
 * Выключить режим, когда всё будет готово:
 *   1) здесь поставить DEMO_MODE = false;
 *   2) в Vercel добавить переменную PAYMENTS_ENABLED = true
 *      (без неё /api/create-invoice не выставит счёт, даже если кто-то
 *      дёрнет его напрямую).
 *   3) по желанию вернуть цены в <meta name="description"> (для Google):
 *      index.html  — «... From $15.» (description и og:description)
 *      gallery.html — «... From $15 / 5 images.»
 *      services.html — «Dord AI Studio pricing: free sample, Hero Shot $15 (5 images),
 *        Product Set $55 (15 images), Catalog $220 (50 images), product video
 *        from $39, monthly studio from $250. ...»
 *
 * Бесплатный пример в этом режиме тоже выключен (на странице и на сервере /api/notify).
 * Тексты про него уже переписаны под «превью 640×640 с водяным знаком».
 */
(function () {
  var DEMO_MODE = true;
  if (!DEMO_MODE) return;

  var isBots = /bots(\.html)?$/.test(location.pathname);
  var CONTACT = isBots ? '#lead' : 'bots.html#lead';

  var TEXT = {
    ru: {
      t: 'Сайт работает в ознакомительном режиме',
      d: 'Это демонстрация будущих возможностей — услуги пока не предоставляются. ' +
         'Когда заработаем в полную силу, это будет сразу видно. Форма связи работает.',
      b: 'Связаться',
    },
    en: {
      t: 'Preview mode',
      d: 'This site is a preview of what is coming — services are not available yet. ' +
         'You will see it right away when we launch. The contact form works.',
      b: 'Contact us',
    },
    he: {
      t: 'האתר במצב תצוגה',
      d: 'זוהי הדגמה של היכולות העתידיות — השירותים עדיין אינם ניתנים. ' +
         'כשנעלה לאוויר במלואנו, זה ייראה מיד. טופס יצירת הקשר פעיל.',
      b: 'צרו קשר',
    },
  };

  function lang() {
    var l = 'en';
    try {
      l = isBots ? (localStorage.getItem('dord_bots_lang') || 'ru')
                 : (localStorage.getItem('dord_lang') || 'en');
    } catch (e) {}
    return TEXT[l] ? l : 'en';
  }

  // ---------- что прячем ----------
  var css =
    // цены
    '.pack-price,.video-card-price,.btn-price,.series-big-price,.cart-item-price,' +
    '.cart-total-amount,.price,.demo-hide{display:none!important}' +
    // корзина, оплата, кнопки «в корзину» / «заказать»
    '.cart-sidebar,.mobile-cart-btn,.cart-sheet,.cart-sheet-overlay,.btn-pay,' +
    '.btn-add-cart,.video-add-btn,.pack-cta,.pay-status,.cart-pay-note,.demo-off{display:none!important}' +
    // бесплатный пример и призывы «заказать» — пока бизнес не открыт, их нет
    '.free-sample-block,.free-sample-row,#sampleModal,.gallery-cta-final,[data-i18n="hero.cta1"],' +
    'a[href*="dordai_art_support_bot"]{display:none!important}' +
    // карточки пакетов оставляем (без цены и без кнопки): им курсор «рука» ни к чему
    '.video-card{cursor:default!important}' +
    // сама плашка
    '.demo-bar{position:relative;z-index:9999;background:linear-gradient(135deg,#004aad,#00c896);' +
    'color:#fff;font:500 13px/1.45 Inter,Heebo,system-ui,sans-serif;padding:10px 16px}' +
    '.demo-bar-in{max-width:1200px;margin:0 auto;display:flex;align-items:center;gap:14px;flex-wrap:wrap}' +
    '.demo-bar b{display:block;font-weight:800;font-size:14px}' +
    '.demo-bar p{margin:0;flex:1 1 320px;opacity:.95}' +
    '@media(max-width:600px){.demo-bar{padding:8px 12px;font-size:12px}.demo-bar b{font-size:13px}' +
    '.demo-bar-in{gap:8px}.demo-bar p{flex-basis:100%}.demo-bar a{padding:6px 12px}}' +
    '.demo-bar a{flex:0 0 auto;background:#fff;color:#004aad;font-weight:800;text-decoration:none;' +
    'padding:8px 16px;border-radius:10px;white-space:nowrap}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  // Цены, вписанные прямо в текст («5 sec — $39», «from $15»): прячем такие строки целиком
  var PRICE_RE = /(\$\s?\d|₪\s?\d|\d\s?₪)/;
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1 };

  // Свой текст элемента — без текста вложенных тегов
  function ownText(el) {
    var t = '';
    for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3) t += n.nodeValue;
    return t;
  }

  function sweep() {
    var els = document.body.querySelectorAll('li,p,span,small,div,strong,b,h3,h4,td');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      // пример переписки бота (bots.html) — это не наш прайс, его не трогаем
      if (SKIP[el.tagName] || el.closest('.demo-bar,.chat,.roi-note')) continue;
      // прячем только тот элемент, в СОБСТВЕННОМ тексте которого стоит цена,
      // а не весь блок вокруг него
      if (PRICE_RE.test(ownText(el))) (el.closest('.hero-stat') || el).classList.add('demo-hide');
    }
  }

  // ---------- плашка ----------
  function renderBar() {
    var L = TEXT[lang()];
    var bar = document.getElementById('demoBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'demoBar';
      bar.className = 'demo-bar';
      bar.setAttribute('role', 'status');
      bar.innerHTML = '<div class="demo-bar-in"><p><b></b><span></span></p><a></a></div>';
      document.body.insertBefore(bar, document.body.firstChild);
    }
    // только меняем текст, не пересоздаём — чтобы клик по «Связаться» не сорвался
    bar.dir = lang() === 'he' ? 'rtl' : 'ltr';
    bar.querySelector('b').textContent = '🛠 ' + L.t;
    bar.querySelector('span').textContent = L.d;
    var a = bar.querySelector('a');
    a.textContent = L.b + ' →';
    a.href = CONTACT;
  }

  function hideWrappers() {
    var sel = '.free-sample-block,.free-sample-row';
    document.querySelectorAll(sel).forEach(function (el) {
      var w = el.closest('.section-wrap,.section-wrap-alt');
      if (w) w.classList.add('demo-off');
    });
    document.querySelectorAll('.gallery-cta-final').forEach(function (el) {
      var d = el.previousElementSibling;
      if (d && d.classList.contains('section-divider-gallery')) d.classList.add('demo-off');
    });
  }

  function init() {
    renderBar();
    hideWrappers();
    sweep();
    // header/footer и переводы подгружаются позже — подчищаем ещё раз
    var timer;
    new MutationObserver(function () {
      clearTimeout(timer);
      timer = setTimeout(sweep, 150);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    // смена языка — перерисовать текст плашки
    document.addEventListener('click', function () { setTimeout(renderBar, 60); }, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
