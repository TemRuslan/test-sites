(function () {
  var $ = function (id) { return document.getElementById(id); };
  var form = $('form'), bar = $('bar'), ok = $('ok'), fail = $('fail');
  var boxes = [].slice.call(form.querySelectorAll('input[name="works[]"]'));
  var tiles = [].slice.call(document.querySelectorAll('[data-work]'));
  var pastForm = false;

  function box(name) { return boxes.filter(function (b) { return b.value === name; })[0]; }
  function plural(n) {
    var a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return n + ' работа';
    if (a > 1 && a < 5 && (b < 12 || b > 14)) return n + ' работы';
    return n + ' работ';
  }

  // Кнопки «в заявку» на карточках работ связаны с галочками в форме
  tiles.forEach(function (t) {
    var big = t.classList.contains('card'), b = document.createElement('button');
    b.type = 'button';
    b.className = big ? 'btn btn-haze add' : 'plus';
    if (!big) b.setAttribute('aria-label', 'Добавить в заявку: ' + t.dataset.work);
    b.addEventListener('click', function () {
      var c = box(t.dataset.work);
      c.checked = !c.checked;
      sync();
    });
    (big ? t.querySelector('.card-body') : t).appendChild(b);
  });

  function sync() {
    tiles.forEach(function (t) {
      var on = box(t.dataset.work).checked, b = t.querySelector('button');
      t.classList.toggle('on', on);
      if (t.classList.contains('card')) b.textContent = on ? 'Убрать из заявки' : 'Добавить в заявку';
      else b.setAttribute('aria-pressed', on);
    });
    var n = boxes.filter(function (b) { return b.checked; }).length;
    if (n) $('bar-text').textContent = 'В заявке ' + plural(n);
    bar.hidden = !n || pastForm;
  }
  boxes.forEach(function (b) { b.addEventListener('change', sync); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      pastForm = e[0].isIntersecting || e[0].boundingClientRect.top < 0; // форма видна или уже пролистана
      sync();
    }).observe($('zayavka'));
  }
  sync();

  // Проверка полей
  function digits(v) { return v.replace(/\D/g, ''); }
  var rules = {
    name: function (el) { return el.value.trim().length > 1 ? '' : 'Напишите, как к вам обращаться'; },
    phone: function (el) {
      var d = digits(el.value);
      if (!d) return 'Укажите телефон, чтобы мы могли перезвонить';
      return d.length >= 10 && d.length <= 15 ? '' : 'Проверьте номер: в нём должно быть не меньше 10 цифр';
    },
    email: function (el) {
      var v = el.value.trim();
      return !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Проверьте адрес почты, например name@mail.ru';
    },
    consent: function (el) { return el.checked ? '' : 'Без согласия мы не можем принять заявку'; }
  };
  function check(k) {
    var el = $('f-' + k), msg = rules[k](el), e = $('e-' + k);
    e.textContent = msg; e.hidden = !msg;
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    return !msg;
  }
  Object.keys(rules).forEach(function (k) {
    var el = $('f-' + k);
    el.addEventListener('change', function () { check(k); });
    el.addEventListener('input', function () { if (el.hasAttribute('aria-invalid')) check(k); });
  });
  $('f-phone').addEventListener('blur', function () {
    var d = digits(this.value);
    if (d.length === 10) d = '7' + d;
    if (d.length === 11 && /^[78]/.test(d)) {
      this.value = '+7 (' + d.slice(1, 4) + ') ' + d.slice(4, 7) + '-' + d.slice(7, 9) + '-' + d.slice(9);
    }
  });

  form.noValidate = true;
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    fail.hidden = true;
    var bad = Object.keys(rules).filter(function (k) { return !check(k); });
    if (bad.length) { $('f-' + bad[0]).focus(); return; }
    var btn = form.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = 'Отправляем';
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r.success) throw new Error(r.message || '');
        form.reset(); sync();
        form.hidden = true; ok.hidden = false; ok.focus();
      })
      .catch(function () {
        fail.innerHTML = 'Заявка не отправилась. Попробуйте ещё раз, позвоните <a href="tel:+79152868699">+7 (915) 286-86-99</a> или напишите на <a href="mailto:olympia1105@mail.ru">olympia1105@mail.ru</a>';
        fail.hidden = false;
      })
      .then(function () { btn.disabled = false; btn.textContent = 'Отправить заявку'; });
  });
  $('again').addEventListener('click', function () { ok.hidden = true; form.hidden = false; $('f-name').focus(); });

  // Горизонт в блоке о законах и закат в контактах идут вслед за прокруткой
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, wait = false;
  var scenes = [document.querySelector('.law'), $('zakat')];
  function paint() {
    wait = false;
    var h = window.innerHeight;
    scenes.forEach(function (el) {
      var b = el.getBoundingClientRect();
      if (b.bottom < -80 || b.top > h + 80) return;
      var p = (h - b.top) / (h * 0.2 + b.height); // 0, когда блок появился снизу; 1, когда он показан целиком
      el.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
    });
  }
  if (!calm) {
    window.addEventListener('scroll', function () { if (!wait) { wait = true; requestAnimationFrame(paint); } }, { passive: true });
    window.addEventListener('resize', paint);
    paint();
  }
})();
