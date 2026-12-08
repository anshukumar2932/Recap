(function () {
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var xp = document.querySelector('.g-xp'), track = document.querySelector('.track'), steps = document.querySelector('.steps');
  var hero = document.querySelector('.popup-swap'), queued = false;
  function progress(el) {
    return Math.min(Math.max((innerHeight * 0.9 - el.getBoundingClientRect().top) / (innerHeight * 0.55), 0), 1);
  }
  function draw() {
    queued = false;
    var max = document.documentElement.scrollHeight - innerHeight;
    if (xp) xp.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
    if (track) {
      var n = Math.round(progress(track) * track.children.length);
      for (var i = 0; i < track.children.length; i++) track.children[i].classList.toggle('on', i < n);
    }
    if (steps) steps.style.setProperty('--fill-width', progress(steps) * 100 + '%');
  }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true });
  addEventListener('resize', draw);
  draw();

  if (calm || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (list) {
    list.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('g-in'); io.unobserve(en.target); }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('.feature,.step,.about-card,details,.section-heading,section .screenshot-card:not(.hero .screenshot-card)').forEach(function (el) {
    el.classList.add('g-js'); io.observe(el);
  });
})();
