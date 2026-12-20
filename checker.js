/* Work permit eligibility checker. Answers stay in the browser; only the optional contact form sends data. */
(function () {
  var form = document.getElementById('ck-form');
  if (!form) return;
  var IDS = ['nat', 'age', 'job', 'exp', 'offer', 'passport', 'record', 'ban'];
  var SHORTAGE = ['driver', 'build', 'cnc', 'courier'];
  var JOBS = { driver: 'Truck driver (C+E)', build: 'Construction / tile mason', cnc: 'CNC operator / welder', courier: 'Food delivery courier', hq: 'Highly qualified role', other: 'Other job' };
  var $ = function (id) { return document.getElementById(id); };
  var resBox = $('ck-result'), checklist = $('ck-checklist');
  var overlay = $('ck-overlay'), timer = null, lastKey = '', lastFocus = null, current = null;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  function answers() {
    var a = {};
    IDS.forEach(function (id) { var el = form.querySelector('input[name="' + id + '"]:checked'); if (el) a[id] = el.value; });
    return a;
  }

  function verdict(a, complete) {
    if (a.nat === 'eu') return { tone: 'info', title: 'No work permit needed', body: 'Citizens of the EU, EEA and Switzerland can work in Romania without a work permit or work visa. You only register your residence after arrival.' };
    if (!complete) return { tone: 'info', title: 'Answer all questions', body: 'Your result appears here as soon as all 8 questions are answered.' };
    var block = [];
    if (a.age === 'no') block.push('You must be at least 18 years old.');
    if (a.passport === 'no') block.push('A valid passport is required for the visa application. Please apply for a passport first.');
    if (a.record === 'no') block.push('A clean criminal record certificate is required.');
    if (a.ban === 'yes') block.push('An existing entry ban must be resolved first. Please seek independent legal advice.');
    if (block.length) return { tone: 'bad', title: 'Not eligible at the moment', body: 'Based on your answers, you cannot apply yet:', notes: block };
    var route = null;
    if (a.nat === 'mus' || a.job === 'hq') route = 'D/AM1 work visa. This route is outside the shortage-occupation list and the annual quota.';
    else if (SHORTAGE.indexOf(a.job) > -1) route = 'D/AM2 work visa for occupations on Romania\u2019s shortage-occupation list. Counts towards the 2027 quota.';
    var notes = [];
    if (a.passport === 'short') notes.push('Your passport expires in less than 6 months. Renew it before you apply: the visa process takes time and a passport with at least 6 months of validity is strongly recommended.');
    if (a.exp === '0') notes.push('Employers usually ask for proven experience. With less than 1 year, your chances are lower.');
    if (a.offer === 'no') notes.push('You cannot apply on your own: a Romanian employer must first make you a firm job offer and file the request on WorkinRomania.gov.ro.');
    if (!route) return { tone: 'warn', title: 'Depends on your occupation', body: 'For most non-EU workers, the job must be on Romania\u2019s current shortage-occupation list. Contact us with your exact job and we will check it for you, free of charge.', notes: notes };
    if (a.offer === 'no' || a.exp === '0' || a.passport === 'short') return { tone: 'warn', title: 'Likely eligible \u2013 next step needed', body: 'You meet the basic conditions, but something is still missing before an application can be made.', route: route, notes: notes };
    return { tone: 'ok', title: 'Likely eligible to apply', body: 'Based on your answers, you meet the basic conditions. Your employer starts the procedure; then you apply for the visa at the Romanian consulate.', route: route };
  }

  function fill(box, r, titleTag) {
    box.innerHTML = '';
    var h = document.createElement(titleTag); h.textContent = r.title; box.appendChild(h);
    var p = document.createElement('p'); p.textContent = r.body; box.appendChild(p);
    if (r.route) { var rp = document.createElement('p'); rp.className = 'route'; var s = document.createElement('strong'); s.textContent = 'Visa route: '; rp.appendChild(s); rp.appendChild(document.createTextNode(r.route)); box.appendChild(rp); }
    if (r.notes && r.notes.length) { var ul = document.createElement('ul'); r.notes.forEach(function (n) { var li = document.createElement('li'); li.textContent = n; ul.appendChild(li); }); box.appendChild(ul); }
  }

  function update(fromUser) {
    var a = answers(), done = IDS.filter(function (id) { return a[id]; }).length;
    $('ck-count').textContent = done + ' of 8 answered';
    $('ck-bar').style.width = Math.round(done / 8 * 100) + '%';
    var r = verdict(a, done === 8);
    current = { r: r, a: a };
    resBox.setAttribute('data-tone', r.tone);
    fill($('ck-result-body'), r, 'h2');
    checklist.hidden = !(r.tone === 'ok' || r.tone === 'warn');
    var good = r.tone === 'ok' || r.tone === 'warn';
    var key = r.tone + '|' + r.title;
    if (!good) { lastKey = ''; if (!overlay.hidden) closePop(); }
    else if (fromUser && key !== lastKey) { lastKey = key; openPop(r); }
  }

  /* ---------- popup ---------- */
  function fireworks() {
    var layer = $('ck-fw'); layer.innerHTML = '';
    if (reduce && reduce.matches) return;
    var bursts = [[20, 22, 0], [78, 18, .5], [50, 12, 1.1], [15, 62, 1.7], [84, 58, 2.3], [50, 80, 2.9], [30, 35, 3.6], [70, 40, 4.2]];
    var colors = ['#D9BC78', '#FFFFFF', '#F1DCA4', '#4FAF86', '#D9BC78'];
    bursts.forEach(function (bt, b) {
      for (var i = 0; i < 18; i++) {
        var ang = i / 18 * Math.PI * 2, dist = 90 + ((i * 37 + b * 11) % 50), size = 4 + (i % 3) * 2, c = colors[(i + b) % 5];
        var el = document.createElement('i');
        el.style.cssText = 'left:' + bt[0] + '%;top:' + bt[1] + '%;width:' + size + 'px;height:' + size + 'px;background:' + c + ';box-shadow:0 0 8px ' + c + ';--dx:' + Math.round(Math.cos(ang) * dist) + 'px;--dy:' + Math.round(Math.sin(ang) * dist + 30) + 'px;animation-delay:' + (bt[2] + (i % 3) * .04).toFixed(2) + 's';
        layer.appendChild(el);
      }
    });
  }
  function startTimer() {
    clearTimeout(timer);
    var t = $('ck-timer'); t.classList.remove('run'); void t.offsetWidth; t.classList.add('run'); t.hidden = false;
    timer = setTimeout(closePop, 12000);
  }
  function stopTimer() { clearTimeout(timer); $('ck-timer').hidden = true; $('ck-autoclose').hidden = true; }
  function openPop(r) {
    $('ck-pop-title').textContent = r.tone === 'ok' ? 'Congratulations!' : 'You are almost there!';
    $('ck-pop-title').style.color = r.tone === 'ok' ? '#006039' : '#7D5F1C';
    $('ck-pop-sub').textContent = r.title;
    $('ck-pop-text').textContent = r.body;
    var extra = $('ck-pop-extra'); extra.innerHTML = '';
    if (r.route) { var rp = document.createElement('p'); rp.className = 'route'; var s = document.createElement('strong'); s.textContent = 'Visa route: '; rp.appendChild(s); rp.appendChild(document.createTextNode(r.route)); extra.appendChild(rp); }
    if (r.notes && r.notes.length) { var ul = document.createElement('ul'); r.notes.forEach(function (n) { var li = document.createElement('li'); li.textContent = n; ul.appendChild(li); }); extra.appendChild(ul); }
    $('ck-actions').hidden = false; $('ck-cf').hidden = true; $('ck-autoclose').hidden = false;
    if (!$('ck-sent').hidden) { $('ck-actions').hidden = true; }
    lastFocus = document.activeElement;
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    fireworks(); startTimer();
    $('ck-close').focus();
  }
  function closePop() {
    clearTimeout(timer);
    if (overlay.hidden) return;
    overlay.hidden = true; document.body.style.overflow = '';
    $('ck-fw').innerHTML = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  overlay.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closePop(); return; }
    if (e.key !== 'Tab') return;
    var f = overlay.querySelectorAll('button:not([hidden]), a[href], input:not([type=hidden]):not([tabindex="-1"])');
    f = Array.prototype.filter.call(f, function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closePop(); });
  $('ck-close').addEventListener('click', closePop);
  $('ck-seeneeds').addEventListener('click', function () { closePop(); checklist.scrollIntoView({ behavior: reduce && reduce.matches ? 'auto' : 'smooth', block: 'start' }); });
  $('ck-openform').addEventListener('click', function () { stopTimer(); $('ck-actions').hidden = true; $('ck-cf').hidden = false; $('cf-name').focus(); });
  $('ck-nothanks').addEventListener('click', closePop);

  /* ---------- contact form ---------- */
  var cf = $('ck-cf');
  cf.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('cf-name').value.trim(), phone = $('cf-phone').value.trim(), ok = true;
    $('cf-name-err').textContent = name ? '' : 'Please enter your name.';
    $('cf-phone-err').textContent = /^\+\d[\d\s-]{7,17}$/.test(phone) ? '' : 'Enter your WhatsApp number with country code, e.g. +92 300 1234567.';
    $('cf-c1-err').textContent = $('cf-c1').checked ? '' : 'Please tick this box so we are allowed to contact you.';
    if (!name || $('cf-phone-err').textContent || !$('cf-c1').checked) ok = false;
    if (!ok) { var first = cf.querySelector('.ck-err:not(:empty)'); if (first) first.previousElementSibling && first.previousElementSibling.focus && first.previousElementSibling.focus(); return; }
    var btn = $('cf-submit'); btn.disabled = true; btn.textContent = 'Sending\u2026';
    var data = new FormData(cf);
    if (current) { data.append('result', current.r.title); data.append('job', JOBS[current.a.job] || ''); }
    fetch('/checker-send.php', { method: 'POST', body: data, headers: { 'Accept': 'application/json' } })
      .then(function (res) { return res.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error('fail');
        cf.hidden = true; $('ck-sent').hidden = false; $('ck-sent').focus();
      })
      .catch(function () {
        $('cf-send-err').textContent = 'Sorry, your details could not be sent. Please message us on WhatsApp (+40 773 752 078) or email admin@gillanigroup.eu.';
        btn.disabled = false; btn.textContent = 'Send my details';
      });
  });

  form.addEventListener('change', function () { update(true); });
  $('ck-reset').addEventListener('click', function () { form.reset(); lastKey = ''; update(false); window.scrollTo({ top: form.getBoundingClientRect().top + window.scrollY - 100, behavior: 'auto' }); });
  update(false);
})();
