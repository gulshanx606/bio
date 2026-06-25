/* ================================================
   ADMIN.JS — Portfolio Admin Panel
   ================================================ */
'use strict';

const Admin = {
  data: null,
  storageKey: 'gr_portfolio_data_session',
  adminKey: '!nn0v@ti0n#2000',
  _previewTimer: null,

  /* ── Init ──────────────────────────────────────── */
  async init() {
    if (this.isLoggedIn()) {
      this.showEditor();
      await this.loadData();
      try { this.populateForms(); } catch(e) { console.error('populateForms error:', e); }
      this.bindEvents();
    } else {
      this.showLogin();
    }
  },

  /* ── Auth ──────────────────────────────────────── */
  isLoggedIn() {
    return sessionStorage.getItem('gk_admin_session') === '1';
  },
  login(password) {
    if (password === this.adminKey) {
      sessionStorage.setItem('gk_admin_session', '1');
      return true;
    }
    return false;
  },
  logout() {
    sessionStorage.removeItem('gk_admin_session');
    location.reload();
  },

  /* ── Show/Hide Screens ──────────────────────────── */
  showLogin()  { document.getElementById('loginScreen').style.display  = 'flex';  document.getElementById('editorScreen').style.display = 'none'; },
  showEditor() { document.getElementById('loginScreen').style.display  = 'none';  document.getElementById('editorScreen').style.display = 'block'; },

  /* ── Load Data ──────────────────────────────────── */
  async loadData() {
    // Always fetch the JSON file as the source of truth
    let fileData = null;
    try {
      const res = await fetch('data/resume.json?v=' + Date.now());
      fileData = await res.json();
    } catch(e) {}

    if (!fileData) {
      this.showToast('Could not load resume.json — starting with empty data', 'error');
      this.data = { personal: {}, skills: [], experience: [], projects: [], education: [], certifications: [] };
      return;
    }

    // Use sessionStorage for in-session drafts (cleared when browser tab is closed)
    const stored = sessionStorage.getItem(this.storageKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed !== null && typeof parsed === 'object' && parsed._v === fileData._v) {
          this.data = parsed;
          return;
        }
        // Version mismatch — discard stale draft and use fresh file data
        sessionStorage.removeItem(this.storageKey);
      } catch(e) {}
    }

    this.data = fileData;
  },

  /* ── Populate Forms ─────────────────────────────── */
  populateForms() {
    if (!this.data) return;
    const p = this.data.personal || {};
    this.setVal('editName',     p.name);
    this.setVal('editEmail',    p.email);
    this.setVal('editPhone',    p.phone);
    this.setVal('editLocation', p.location);
    this.setVal('editGithub',   p.social?.github);
    this.setVal('editLinkedin', p.social?.linkedin);
    // PDF-specific arrays
    this.setVal('editKeyHighlights', (this.data.keyHighlights || []).join('\n'));
    this.setVal('editAchievements',  (this.data.achievements  || []).join('\n'));

    // Section editors
    this.renderSkillEditor(this.data.skills || []);
    this.renderSkillCatsEditor(this.data.skillCategories || []);
    this.renderExpEditor(this.data.experience || []);
    this.renderProjEditor(this.data.projects || []);
    this.renderEduEditor(this.data.education || []);
    this.renderCertEditor(this.data.certifications || []);

    this.updatePreview();
  },

  /* ── Skills Editor (website skill bars) ─────────── */
  renderSkillEditor(skills) {
    const container = document.getElementById('skillsEditor');
    if (!container) return;
    container.innerHTML = (skills || []).map((s, i) => `
      <div class="admin-item" data-idx="${i}">
        <div class="admin-item-header">
          <span class="admin-item-title">${s.name || 'Skill'}</span>
          <button class="admin-btn-remove" data-type="skills" data-idx="${i}" title="Remove"><i class="bi bi-trash3"></i></button>
        </div>
        <div class="row g-2">
          <div class="col-6"><label class="admin-label">Skill Name</label>
            <input class="admin-input" value="${this._esc(s.name)}" data-field="skills.${i}.name" placeholder="Skill name"></div>
          <div class="col-3"><label class="admin-label">Level %</label>
            <input class="admin-input" type="number" min="0" max="100" value="${s.level || 0}" data-field="skills.${i}.level"></div>
          <div class="col-3"><label class="admin-label">Category</label>
            <input class="admin-input" value="${this._esc(s.category)}" data-field="skills.${i}.category"></div>
        </div>
      </div>
    `).join('');
    this.bindFieldInputs(container);
  },

  /* ── Skill Categories Editor (PDF format) ────────── */
  renderSkillCatsEditor(cats) {
    const container = document.getElementById('skillCatsEditor');
    if (!container) return;
    container.innerHTML = (cats || []).map((c, i) => `
      <div class="admin-item" data-idx="${i}">
        <div class="admin-item-header">
          <span class="admin-item-title">${this._esc(c.name) || 'Category'}</span>
          <button class="admin-btn-remove" data-type="skillCategories" data-idx="${i}" title="Remove"><i class="bi bi-trash3"></i></button>
        </div>
        <div class="row g-2">
          <div class="col-md-4"><label class="admin-label">Category Name</label>
            <input class="admin-input" value="${this._esc(c.name)}" data-field="skillCategories.${i}.name"></div>
          <div class="col-md-8"><label class="admin-label">Skills list (comma-separated, as it appears in PDF)</label>
            <textarea class="admin-input" rows="2" data-field="skillCategories.${i}.items">${this._esc(c.items)}</textarea></div>
        </div>
      </div>
    `).join('');
    this.bindFieldInputs(container);
  },

  /* ── Experience Editor ──────────────────────────── */
  renderExpEditor(experience) {
    const container = document.getElementById('expEditor');
    if (!container) return;
    container.innerHTML = (experience || []).map((e, i) => `
      <div class="admin-item" data-idx="${i}">
        <div class="admin-item-header">
          <span class="admin-item-title">${this._esc(e.role) || 'Role'} @ ${this._esc(e.company) || 'Company'}</span>
          <button class="admin-btn-remove" data-type="experience" data-idx="${i}" title="Remove"><i class="bi bi-trash3"></i></button>
        </div>
        <div class="row g-2">
          <div class="col-md-6"><label class="admin-label">Role</label>
            <input class="admin-input" value="${this._esc(e.role)}" data-field="experience.${i}.role"></div>
          <div class="col-md-6"><label class="admin-label">Company</label>
            <input class="admin-input" value="${this._esc(e.company)}" data-field="experience.${i}.company"></div>
          <div class="col-12"><label class="admin-label">Period</label>
            <input class="admin-input" value="${this._esc(e.period)}" data-field="experience.${i}.period"></div>
          <div class="col-12"><label class="admin-label">Bullet Points — one per line (each line = one bullet in PDF)</label>
            <textarea class="admin-input" rows="7" data-field="experience.${i}.bullets_text" placeholder="Enter each bullet point on a new line...">${this._esc((e.bullets || e.responsibilities || []).join('\n'))}</textarea></div>
        </div>
      </div>
    `).join('');
    this.bindFieldInputs(container);
  },

  /* ── Projects Editor ─────────────────────────────── */
  renderProjEditor(projects) {
    const container = document.getElementById('projEditor');
    if (!container) return;
    container.innerHTML = (projects || []).map((p, i) => `
      <div class="admin-item" data-idx="${i}">
        <div class="admin-item-header">
          <span class="admin-item-title">${this._esc(p.title) || 'Project'}</span>
          <button class="admin-btn-remove" data-type="projects" data-idx="${i}" title="Remove"><i class="bi bi-trash3"></i></button>
        </div>
        <div class="row g-2">
          <div class="col-12"><label class="admin-label">Title</label>
            <input class="admin-input" value="${this._esc(p.title)}" data-field="projects.${i}.title"></div>
          <div class="col-12"><label class="admin-label">Bullet Points — one per line (each line = one bullet in PDF)</label>
            <textarea class="admin-input" rows="4" data-field="projects.${i}.bullets_text" placeholder="Enter each bullet point on a new line...">${this._esc((p.bullets || (p.description ? [p.description] : [])).join('\n'))}</textarea></div>
          <div class="col-12"><label class="admin-label">GitHub URL</label>
            <input class="admin-input" value="${this._esc(p.github)}" data-field="projects.${i}.github"></div>
        </div>
      </div>
    `).join('');
    this.bindFieldInputs(container);
  },

  /* ── Education Editor ────────────────────────────── */
  renderEduEditor(education) {
    const container = document.getElementById('eduEditor');
    if (!container) return;
    container.innerHTML = (education || []).map((e, i) => `
      <div class="admin-item" data-idx="${i}">
        <div class="admin-item-header">
          <span class="admin-item-title">${this._esc(e.institution) || 'Institution'}</span>
          <button class="admin-btn-remove" data-type="education" data-idx="${i}" title="Remove"><i class="bi bi-trash3"></i></button>
        </div>
        <div class="row g-2">
          <div class="col-md-6"><label class="admin-label">Institution</label>
            <input class="admin-input" value="${this._esc(e.institution)}" data-field="education.${i}.institution"></div>
          <div class="col-md-6"><label class="admin-label">Location</label>
            <input class="admin-input" value="${this._esc(e.location)}" data-field="education.${i}.location"></div>
          <div class="col-md-6"><label class="admin-label">Degree</label>
            <input class="admin-input" value="${this._esc(e.degree)}" data-field="education.${i}.degree" placeholder="e.g. Bachelor of Computer Applications"></div>
          <div class="col-md-6"><label class="admin-label">Field / Major</label>
            <input class="admin-input" value="${this._esc(e.field)}" data-field="education.${i}.field" placeholder="e.g. Computer Science"></div>
          <div class="col-md-6"><label class="admin-label">Degree Line (as shown in PDF)</label>
            <input class="admin-input" value="${this._esc(e.degreeHtml)}" data-field="education.${i}.degreeHtml" placeholder="e.g. Bachelor of Computer Applications | Computer Science"></div>
          <div class="col-md-3"><label class="admin-label">Grade / %</label>
            <input class="admin-input" value="${this._esc(e.grade)}" data-field="education.${i}.grade" placeholder="e.g. 8.5 CGPA"></div>
          <div class="col-md-3"><label class="admin-label">Period</label>
            <input class="admin-input" value="${this._esc(e.period)}" data-field="education.${i}.period"></div>
        </div>
      </div>
    `).join('');
    this.bindFieldInputs(container);
  },

  /* ── Certifications Editor ────────────────────────── */
  renderCertEditor(certs) {
    const container = document.getElementById('certEditor');
    if (!container) return;
    container.innerHTML = (certs || []).map((c, i) => `
      <div class="admin-item" data-idx="${i}">
        <div class="admin-item-header">
          <span class="admin-item-title">${this._esc(c.name) || 'Certification'}</span>
          <button class="admin-btn-remove" data-type="certifications" data-idx="${i}" title="Remove"><i class="bi bi-trash3"></i></button>
        </div>
        <div class="row g-2">
          <div class="col-12"><label class="admin-label">Certification Name</label>
            <input class="admin-input" value="${this._esc(c.name)}" data-field="certifications.${i}.name" placeholder="e.g. IBM Data Engineering Professional Certificate"></div>
          <div class="col-md-6"><label class="admin-label">Issuer / Organization</label>
            <input class="admin-input" value="${this._esc(c.issuer)}" data-field="certifications.${i}.issuer" placeholder="e.g. IBM / Coursera"></div>
          <div class="col-md-3"><label class="admin-label">Year</label>
            <input class="admin-input" value="${this._esc(c.year)}" data-field="certifications.${i}.year" placeholder="2024"></div>
          <div class="col-md-3"><label class="admin-label">Icon (Bootstrap)</label>
            <input class="admin-input" value="${this._esc(c.icon || 'bi-award')}" data-field="certifications.${i}.icon" placeholder="bi-award"></div>
        </div>
      </div>
    `).join('');
    this.bindFieldInputs(container);
  },

  /* ── Bind Input Fields ────────────────────────────── */
  bindFieldInputs(container) {
    container.querySelectorAll('[data-field]').forEach(el => {
      el.addEventListener('input', () => {
        const field = el.dataset.field;
        const val   = el.value;

        if (field.endsWith('.bullets_text')) {
          // Convert newline-separated text directly to bullets/responsibilities arrays
          const base = field.replace('.bullets_text', '');
          const arr  = val.split('\n').map(s => s.trim()).filter(Boolean);
          const obj  = this._getByPath(this.data, base);
          if (obj) {
            obj.bullets          = arr;
            obj.responsibilities = arr;
            if (arr.length) obj.description = arr[0];
          }
        } else if (field.endsWith('.technologies_str')) {
          this.setNestedValue(this.data, field, val);
          const obj = this._getByPath(this.data, field.replace('.technologies_str', ''));
          if (obj) obj.technologies = val.split(',').map(s => s.trim()).filter(Boolean);
        } else if (field.endsWith('.tech_str')) {
          this.setNestedValue(this.data, field, val);
          const obj = this._getByPath(this.data, field.replace('.tech_str', ''));
          if (obj) obj.tech = val.split(',').map(s => s.trim()).filter(Boolean);
        } else {
          this.setNestedValue(this.data, field, val);
        }
        this.updatePreview();
      });
    });
  },

  /* ── Bind Events ──────────────────────────────────── */
  bindEvents() {
    // Personal fields
    const personalFields = {
      editName:     'personal.name',
      editEmail:    'personal.email',
      editPhone:    'personal.phone',
      editLocation: 'personal.location',
      editGithub:   'personal.social.github',
      editLinkedin: 'personal.social.linkedin'
    };
    Object.entries(personalFields).forEach(([id, path]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        this.setNestedValue(this.data, path, el.value);
        this.updatePreview();
      });
    });

    // Key Highlights (one per line → array)
    const hlEl = document.getElementById('editKeyHighlights');
    if (hlEl) {
      hlEl.addEventListener('input', () => {
        if (this.data) this.data.keyHighlights = hlEl.value.split('\n').map(s => s.trim()).filter(Boolean);
        this.updatePreview();
      });
    }

    // Achievements (one per line → array)
    const achEl = document.getElementById('editAchievements');
    if (achEl) {
      achEl.addEventListener('input', () => {
        if (this.data) this.data.achievements = achEl.value.split('\n').map(s => s.trim()).filter(Boolean);
        this.updatePreview();
      });
    }

    // Unified click delegation: handles remove buttons AND all add buttons
    document.addEventListener('click', e => {
      // ── Remove ──
      const removeBtn = e.target.closest('.admin-btn-remove');
      if (removeBtn) {
        const type = removeBtn.dataset.type;
        const idx  = parseInt(removeBtn.dataset.idx);
        if (!isNaN(idx) && this.data && Array.isArray(this.data[type])) {
          this.data[type].splice(idx, 1);
          this.refreshEditor(type);
          this._syncLocalStorage();
          this.updatePreview();
        }
        return;
      }

      // ── Add Skills ──
      if (e.target.closest('#addSkill')) {
        if (!this.data) return;
        if (!Array.isArray(this.data.skills)) this.data.skills = [];
        this.data.skills.push({ name: 'New Skill', icon: 'bi-star', level: 75, category: 'General' });
        this.renderSkillEditor(this.data.skills);
        this._syncLocalStorage();
        this.updatePreview();
        const last = document.querySelector('#skillsEditor .admin-item:last-child');
        if (last) last.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }

      // ── Add Experience ──
      if (e.target.closest('#addExperience')) {
        if (!this.data) return;
        if (!Array.isArray(this.data.experience)) this.data.experience = [];
        this.data.experience.push({ company: 'Company', role: 'Role', period: '2024 – Present', duration: '0 Years', location: 'Remote', type: 'Full-time', description: '', bullets: [], responsibilities: [], technologies: [], achievements: [] });
        this.renderExpEditor(this.data.experience);
        this._syncLocalStorage();
        this.updatePreview();
        const last = document.querySelector('#expEditor .admin-item:last-child');
        if (last) last.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }

      // ── Add Project ──
      if (e.target.closest('#addProject')) {
        if (!this.data) return;
        if (!Array.isArray(this.data.projects)) this.data.projects = [];
        this.data.projects.push({ title: 'New Project', description: '', bullets: [], tech: [], github: '#', demo: '#', gradient: 'linear-gradient(135deg,#050e1f,#0a1f4a)', iconClass: 'bi-folder', impact: 'New', impactLabel: 'Impact', category: 'Data Engineering', featured: false });
        this.renderProjEditor(this.data.projects);
        this._syncLocalStorage();
        this.updatePreview();
        const last = document.querySelector('#projEditor .admin-item:last-child');
        if (last) last.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }

      // ── Add Certification ──
      if (e.target.closest('#addCert')) {
        if (!this.data) return;
        if (!Array.isArray(this.data.certifications)) this.data.certifications = [];
        this.data.certifications.push({ name: 'New Certification', issuer: 'Issuer', year: '2024', icon: 'bi-award', color: '#FF2B2B', credential: '' });
        this.renderCertEditor(this.data.certifications);
        this._syncLocalStorage();
        this.updatePreview();
        const last = document.querySelector('#certEditor .admin-item:last-child');
        if (last) last.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }

      // ── Add Skill Category ──
      if (e.target.closest('#addSkillCat')) {
        if (!this.data) return;
        if (!Array.isArray(this.data.skillCategories)) this.data.skillCategories = [];
        this.data.skillCategories.push({ name: 'New Category', items: 'Skill 1, Skill 2' });
        this.renderSkillCatsEditor(this.data.skillCategories);
        this._syncLocalStorage();
        this.updatePreview();
        const last = document.querySelector('#skillCatsEditor .admin-item:last-child');
        if (last) last.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }

      // ── Add Education ──
      if (e.target.closest('#addEdu')) {
        if (!this.data) return;
        if (!Array.isArray(this.data.education)) this.data.education = [];
        this.data.education.push({ institution: 'New Institution', degree: 'Degree', field: 'Field / Major', location: 'City, Country', degreeHtml: 'Degree | Field', period: '2024 – Present', grade: '' });
        this.renderEduEditor(this.data.education);
        this._syncLocalStorage();
        this.updatePreview();
        const last = document.querySelector('#eduEditor .admin-item:last-child');
        if (last) last.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }
    });

    // Save — write to both sessionStorage (admin draft) and localStorage (index.html reads this)
    document.getElementById('btnSave')?.addEventListener('click', () => {
      this.processFormData();
      const json = JSON.stringify(this.data, null, 2);
      sessionStorage.setItem(this.storageKey, json);
      localStorage.setItem('gr_portfolio_data', json);
      localStorage.setItem('gr_portfolio_version', 'v3');
      this.showToast('Changes saved! index.html is now updated.', 'success');
    });

    // Export JSON
    document.getElementById('btnExport')?.addEventListener('click', () => {
      this.processFormData();
      const blob = new Blob([JSON.stringify(this.data, null, 2)], { type: 'application/json' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = 'resume.json';
      a.click();
      URL.revokeObjectURL(url);
      this.showToast('resume.json exported!', 'success');
    });

    // Reset to file data
    document.getElementById('btnClearStorage')?.addEventListener('click', () => {
      if (confirm('Reset to file data? Your unsaved changes will be lost.')) {
        sessionStorage.removeItem(this.storageKey);
        localStorage.removeItem('gr_portfolio_data');
        localStorage.removeItem('gr_portfolio_version');
        location.reload();
      }
    });

    // Download PDF
    document.getElementById('btnDownloadPDF')?.addEventListener('click', () => {
      this.processFormData();
      if (window.PDFGenerator) PDFGenerator.downloadPDF(this.data);
    });
    document.getElementById('btnDownloadTXT')?.addEventListener('click', () => {
      this.processFormData();
      if (window.PDFGenerator) PDFGenerator.downloadDOCX(this.data);
    });

    // Logout
    document.getElementById('btnLogout')?.addEventListener('click', () => this.logout());

    // Tabs
    document.querySelectorAll('.admin-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        const target = document.getElementById(tab.dataset.target);
        if (target) target.classList.add('active');
      });
    });
  },

  /* ── Refresh a specific editor after splice ───────── */
  refreshEditor(type) {
    const map = {
      skill:           () => this.renderSkillEditor(this.data.skills || []),
      skills:          () => this.renderSkillEditor(this.data.skills || []),
      experience:      () => this.renderExpEditor(this.data.experience || []),
      projects:        () => this.renderProjEditor(this.data.projects || []),
      education:       () => this.renderEduEditor(this.data.education || []),
      skillCategories: () => this.renderSkillCatsEditor(this.data.skillCategories || []),
      certifications:  () => this.renderCertEditor(this.data.certifications || [])
    };
    (map[type] || (() => {}))();
  },

  /* ── Process all form data to real arrays ─────────── */
  processFormData() {
    // Experience: bullets + technologies
    (this.data.experience || []).forEach((e, i) => {
      const techEl = document.querySelector(`[data-field="experience.${i}.technologies_str"]`);
      if (techEl) e.technologies = techEl.value.split(',').map(s => s.trim()).filter(Boolean);
      const bulEl  = document.querySelector(`[data-field="experience.${i}.bullets_text"]`);
      if (bulEl) {
        const arr = bulEl.value.split('\n').map(s => s.trim()).filter(Boolean);
        e.bullets = arr; e.responsibilities = arr;
        if (arr.length) e.description = arr[0];
      }
    });
    // Projects: bullets + technologies
    (this.data.projects || []).forEach((p, i) => {
      const techEl = document.querySelector(`[data-field="projects.${i}.tech_str"]`);
      if (techEl) p.tech = techEl.value.split(',').map(s => s.trim()).filter(Boolean);
      const bulEl  = document.querySelector(`[data-field="projects.${i}.bullets_text"]`);
      if (bulEl) {
        const arr = bulEl.value.split('\n').map(s => s.trim()).filter(Boolean);
        p.bullets = arr;
        if (arr.length) p.description = arr[0];
      }
    });
    // Key Highlights
    const hlEl = document.getElementById('editKeyHighlights');
    if (hlEl && this.data) this.data.keyHighlights = hlEl.value.split('\n').map(s => s.trim()).filter(Boolean);
    // Achievements
    const achEl = document.getElementById('editAchievements');
    if (achEl && this.data) this.data.achievements = achEl.value.split('\n').map(s => s.trim()).filter(Boolean);
  },

  /* ── Sync current data to localStorage so index.html stays live ── */
  _syncLocalStorage() {
    try {
      const json = JSON.stringify(this.data, null, 2);
      localStorage.setItem('gr_portfolio_data', json);
      localStorage.setItem('gr_portfolio_version', 'v3');
    } catch(e) {}
  },

  /* ── Live Preview (renders actual PDF format in iframe) ─── */
  updatePreview() {
    if (!this.data) return;
    clearTimeout(this._previewTimer);
    this._previewTimer = setTimeout(() => {
      // Auto-sync every change so index.html reflects without manual Save
      this._syncLocalStorage();

      const preview = document.getElementById('livePreview');
      if (!preview || !window.PDFGenerator) return;

      let iframe = preview.querySelector('iframe');
      if (!iframe) {
        preview.innerHTML = '';
        iframe = document.createElement('iframe');
        iframe.style.cssText = 'width:100%;height:860px;border:none;border-radius:8px;display:block;background:#fff;';
        iframe.title = 'Resume Preview';
        preview.appendChild(iframe);
      }

      try {
        const html = PDFGenerator._buildPrintHTML(this.data);
        const doc  = iframe.contentDocument || iframe.contentWindow.document;
        doc.open();
        doc.write(html);
        doc.close();
      } catch(e) {
        console.error('Preview render error:', e);
      }
    }, 350);
  },

  /* ── Helpers ──────────────────────────────────────── */
  setVal(id, value) {
    const el = document.getElementById(id);
    if (el) el.value = value || '';
  },
  setNestedValue(obj, path, value) {
    const keys = path.split('.');
    let cur = obj;
    for (let i = 0; i < keys.length - 1; i++) {
      if (!cur[keys[i]]) cur[keys[i]] = {};
      cur = cur[keys[i]];
    }
    const lastKey = keys[keys.length - 1];
    cur[lastKey] = isNaN(value) || value === '' ? value : (Number.isInteger(+value) ? parseInt(value) : parseFloat(value));
  },
  _getByPath(obj, path) {
    return path.split('.').reduce((cur, k) => (cur == null ? null : cur[isNaN(k) ? k : +k]), obj);
  },
  _esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  },
  showToast(msg, type = 'success') {
    const toast = document.getElementById('adminToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.className = 'admin-toast show ' + type;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
  }
};

/* ── Login Form Handler ─────────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', e => {
      e.preventDefault();
      const pw = document.getElementById('adminPassword')?.value;
      if (Admin.login(pw)) {
        Admin.showEditor();
        Admin.loadData().then(() => {
          Admin.populateForms();
          Admin.bindEvents();
        });
      } else {
        const err = document.getElementById('loginError');
        if (err) { err.style.display = 'block'; setTimeout(() => err.style.display = 'none', 3000); }
      }
    });
  }
  await Admin.init();
});
