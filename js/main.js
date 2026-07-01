/* ============================================================
   MAIN.JS — nav scroll state, active-link tracking, scroll
   reveal for sections, and the contact form submission flow.
   ============================================================ */
(function () {
  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------
     1. NAV: background/border after 50px scroll
     --------------------------------------------------------- */
  var nav = document.getElementById('nav');
  function updateNavScrollState() {
    if (window.scrollY > 50) {
      nav.classList.add('scrolled');
    } else {
      nav.classList.remove('scrolled');
    }
  }
  updateNavScrollState();
  window.addEventListener('scroll', updateNavScrollState, { passive: true });

  /* ---------------------------------------------------------
     2. NAV: active link highlighting via IntersectionObserver
     --------------------------------------------------------- */
  var navLinks = document.querySelectorAll('.nav-links a[data-nav]');
  var observedSections = ['about', 'experience', 'projects', 'skills', 'contact']
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  var navObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        var id = entry.target.id;
        navLinks.forEach(function (link) {
          link.classList.toggle('active', link.dataset.nav === id);
        });
      }
    });
  }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });

  observedSections.forEach(function (section) { navObserver.observe(section); });

  /* ---------------------------------------------------------
     3. SCROLL REVEAL: fade/slide sections into view
     --------------------------------------------------------- */
  var revealTargets = document.querySelectorAll('.section');
  if (prefersReducedMotion) {
    revealTargets.forEach(function (el) { el.classList.add('visible'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    revealTargets.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------------------------------------------------------
     4. CONTACT FORM: validate, then submit to Web3Forms.
        Web3Forms delivers the submission straight to
        hassaan.a.ahmed@gmail.com — no mail client is opened.
     --------------------------------------------------------- */
  var WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
  var form = document.getElementById('contact-form');
  var submitBtn = document.getElementById('form-submit');
  var statusEl = document.getElementById('form-status');

  function setStatus(message, type) {
    statusEl.textContent = message;
    statusEl.className = 'form-status' + (type ? ' ' + type : '');
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var name = form.name.value.trim();
      var email = form.email.value.trim();
      var subject = form.subject.value.trim();
      var message = form.message.value.trim();

      if (!name || !email || !message) {
        setStatus('Please fill in your name, email, and message.', 'error');
        return;
      }

      submitBtn.disabled = true;
      var originalLabel = submitBtn.textContent;
      submitBtn.textContent = 'SENDING...';
      setStatus('', '');

      // FormData avoids a JSON content-type preflight that Web3Forms' endpoint rejects.
      var formData = new FormData(form);
      formData.set('subject', subject || 'Portfolio contact from ' + name);

      fetch(WEB3FORMS_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData
      })
        .then(function (res) { return res.json(); })
        .then(function (result) {
          if (!result.success) throw new Error(result.message || 'Request failed');
          setStatus('Message sent — I\'ll reply within 48 hours.', 'success');
          form.reset();
        })
        .catch(function () {
          setStatus('Something went wrong sending your message. Please email hassaan.a.ahmed@gmail.com directly.', 'error');
        })
        .finally(function () {
          submitBtn.disabled = false;
          submitBtn.textContent = originalLabel;
        });
    });
  }
})();
