(function () {
  var hero = document.querySelector('.hero'), main = document.querySelector('main');
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var box = document.createElement('div'), label = document.createElement('span');
  box.className = 'lap'; box.setAttribute('aria-hidden', 'true');
  label.className = 'lap-label';
  hero.appendChild(box);
  var h1 = hero.querySelector('h1'); h1.parentNode.insertBefore(label, h1);
  var colors = ['#3ee68a', '#ffd84d', '#ff8a3d'], text = ['Day 161. One more lap.', 'Day 162. And one more.', 'Day 163. Keep going.'];
  var cells = [], step = 0;
  function build() {
    box.textContent = ''; cells = [];
    var w = box.clientWidth - 12, h = box.clientHeight - 12;
    var nx = Math.round(w / 22), ny = Math.round(h / 22), i;
    function add(x, y) { var c = document.createElement('i'); c.style.left = x + 'px'; c.style.top = y + 'px'; box.appendChild(c); cells.push(c); }
    for (i = 0; i < nx; i++) add(i * w / nx, 0);
    for (i = 0; i < ny; i++) add(w, i * h / ny);
    for (i = 0; i < nx; i++) add(w - i * w / nx, h);
    for (i = 0; i < ny; i++) add(0, h - i * h / ny);
  }
  function paint() {
    var n = cells.length;
    cells.forEach(function (c, i) {
      var lap = Math.floor((step * n - i - 1) / n);
      c.style.background = lap < 0 ? '' : colors[Math.min(lap, 2)];
    });
    label.textContent = text[Math.min(Math.floor(step), 2)];
  }
  var start;
  function run(t) {
    start = start || t;
    step = Math.min((t - start) / 2500, 3);
    paint();
    if (step < 3) requestAnimationFrame(run);
  }
  build();
  if (calm) { step = 3; paint(); } else requestAnimationFrame(run);

  var spine = document.createElement('div'); spine.className = 'spine'; main.appendChild(spine);
  main.style.position = 'relative';
  function fill() {
    spine.style.top = hero.offsetHeight + 'px';
    var r = spine.getBoundingClientRect();
    var p = calm ? 1 : Math.min(Math.max((innerHeight * 0.75 - r.top) / r.height, 0), 1);
    spine.style.setProperty('--fill', p * 100 + '%');
  }
  addEventListener('scroll', fill, { passive: true });
  new ResizeObserver(function () { build(); paint(); fill(); }).observe(hero);
  fill();
})();
