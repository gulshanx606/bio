/* ================================================
   APP.JS — Portfolio Application
   Gulshan Kumar — Data Engineer
   ================================================ */
'use strict';

/* ── Loader ─────────────────────────────────────── */
window.addEventListener('load', () => {
  setTimeout(() => {
    const l = document.getElementById('pageLoader');
    if (l) l.classList.add('hidden');
  }, 800);
});

/* ── Navbar ─────────────────────────────────────── */
const mainNav = document.getElementById('mainNav');
window.addEventListener('scroll', () => {
  if (!mainNav) return;
  mainNav.classList.toggle('scrolled', window.scrollY > 50);
  updateActiveNav();
  updateBackToTop();
}, { passive: true });

function updateActiveNav() {
  const sections = document.querySelectorAll('section[id]');
  const links    = document.querySelectorAll('.nav-links a');
  let current = '';
  sections.forEach(s => {
    if (window.scrollY >= s.offsetTop - 100) current = '#' + s.id;
  });
  links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === current));
}

/* ── Back to Top ────────────────────────────────── */
const btt = document.getElementById('backToTop');
function updateBackToTop() {
  if (btt) btt.classList.toggle('show', window.scrollY > 350);
}
btt?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* ── Smooth scroll for all # links ─────────────── */
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;
  const target = document.querySelector(link.getAttribute('href'));
  if (!target) return;
  e.preventDefault();
  const y = target.getBoundingClientRect().top + window.scrollY - 72;
  window.scrollTo({ top: y, behavior: 'smooth' });
});

/* ── Scroll Reveal ──────────────────────────────── */
// Singleton IO + WeakSet prevents duplicate observers when DOM is mutated
let _revealIO = null;
let _barIO    = null;
const _observed = new WeakSet();

function initScrollReveal() {
  if (!_revealIO) {
    _revealIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          e.target.querySelectorAll('.skill-bar-fill[data-width]').forEach(bar => {
            bar.style.width = bar.dataset.width + '%';
          });
          _revealIO.unobserve(e.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
  }

  if (!_barIO) {
    _barIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.style.width = e.target.dataset.width + '%';
          _barIO.unobserve(e.target);
        }
      });
    }, { threshold: 0.3 });
  }

  document.querySelectorAll('[data-anim]').forEach(el => {
    if (!_observed.has(el)) { _observed.add(el); _revealIO.observe(el); }
  });

  document.querySelectorAll('.skill-bar-fill[data-width]').forEach(bar => {
    if (!_observed.has(bar)) { _observed.add(bar); _barIO.observe(bar); }
  });
}

/* ── Counter Animation ──────────────────────────── */
function animCounter(el) {
  const target   = parseFloat(el.dataset.count || 0);
  const decimals = parseInt(el.dataset.decimals || 0);
  const suffix   = el.dataset.suffix || '';
  const dur = 1600;
  const start = performance.now();
  function step(now) {
    const progress = Math.min((now - start) / dur, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    const val  = target * ease;
    el.textContent = (decimals ? val.toFixed(decimals) : Math.floor(val)) + suffix;
    if (progress < 1) requestAnimationFrame(step);
    else el.textContent = (decimals ? target.toFixed(decimals) : target) + suffix;
  }
  requestAnimationFrame(step);
}

function initCounters() {
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.querySelectorAll('[data-count]').forEach(animCounter);
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.5 });

  // Observe hero stats section
  const heroStats = document.getElementById('heroStats');
  if (heroStats) io.observe(heroStats);
}

/* ── Project Filter ─────────────────────────────── */
document.addEventListener('click', e => {
  const pill = e.target.closest('.filter-pill');
  if (!pill) return;
  document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
  pill.classList.add('active');
  const filter = pill.dataset.filter;
  document.querySelectorAll('.proj-card').forEach(card => {
    card.style.display = (filter === 'All' || card.dataset.category === filter) ? '' : 'none';
  });
});

/* ── Contact Form ───────────────────────────────── */
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', async e => {
    e.preventDefault();
    const btn  = contactForm.querySelector('[type="submit"]');
    const fb   = document.getElementById('formFeedback');
    const name = document.getElementById('contactName')?.value.trim();
    const mail = document.getElementById('contactEmailInput')?.value.trim();
    const msg  = document.getElementById('contactMessage')?.value.trim();

    if (!name || !mail || !msg) { showFeedback(fb, 'error', 'Please fill in all required fields.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { showFeedback(fb, 'error', 'Please enter a valid email.'); return; }

    btn.disabled = true;
    btn.innerHTML = '<i class="bi bi-hourglass-split"></i> Sending...';

    await new Promise(r => setTimeout(r, 1500));

    showFeedback(fb, 'success', "Message sent! I'll get back to you within 24 hours.");
    contactForm.reset();
    btn.disabled = false;
    btn.innerHTML = 'Send Message <i class="bi bi-send"></i>';
  });

  function showFeedback(el, type, msg) {
    if (!el) return;
    // Clear any inline style so the CSS class rule is not overridden
    el.style.display = '';
    el.className = 'form-feedback ' + type;
    el.innerHTML = `<i class="bi bi-${type === 'success' ? 'check-circle-fill' : 'exclamation-circle-fill'}"></i> ${msg}`;
    clearTimeout(el._fbTimer);
    el._fbTimer = setTimeout(() => {
      el.className = 'form-feedback'; // remove success/error → CSS hides via display:none
    }, 5000);
  }
}

/* ── View All Experience Toggle ─────────────────── */
function initExpToggle() {
  const btn = document.getElementById('btnViewAllExp');
  if (!btn) return;

  let expanded = false;

  btn.addEventListener('click', () => {
    expanded = !expanded;
    const hidden = document.querySelectorAll('.exp-item.exp-hidden');
    const all    = document.querySelectorAll('.exp-item');

    if (expanded) {
      // Show all
      hidden.forEach((el, i) => {
        el.style.display = '';
        el.classList.remove('exp-hidden');
        // Re-trigger animation
        setTimeout(() => {
          el.classList.remove('in');
          void el.offsetWidth;
          el.classList.add('in');
        }, i * 120);
      });
      btn.innerHTML = 'Show Less <i class="bi bi-arrow-up"></i>';
    } else {
      // Hide items beyond index 1
      all.forEach((el, i) => {
        if (i >= 2) {
          el.classList.remove('in');
          el.classList.add('exp-hidden');
          el.style.display = 'none';
        }
      });
      btn.innerHTML = 'View All Experience <i class="bi bi-arrow-right"></i>';
      // Scroll back to experience section top
      const sec = document.getElementById('experience');
      if (sec) {
        const y = sec.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    }
  });
}

/* ── DOMContentLoaded Boot ──────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  // Short delay lets renderer inject DOM first
  setTimeout(() => {
    initScrollReveal();
    initCounters();
    initExpToggle();
    // Animate hero elements immediately
    document.querySelectorAll('.hero [data-anim]').forEach((el, i) => {
      setTimeout(() => el.classList.add('in'), 300 + i * 80);
    });
  }, 350);
});

// Re-run scroll reveal after dynamic content is added (singleton IO avoids duplicate observers)
const domMutObserver = new MutationObserver(() => {
  setTimeout(initScrollReveal, 100);
});
domMutObserver.observe(document.body, { childList: true, subtree: true });

window.animCounter = animCounter;
