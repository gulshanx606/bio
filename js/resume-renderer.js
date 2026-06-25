/* ================================================
   RESUME RENDERER — Loads JSON & Populates DOM
   ================================================ */
'use strict';

class ResumeRenderer {
  constructor() {
    this.data = null;
    this.storageKey = 'gr_portfolio_data';
    this.dataVersion = 'v3'; // bump this to bust stale localStorage cache
    this.versionKey  = 'gr_portfolio_version';
  }

  async init() {
    await this.loadData();
    this.render();

    // Live sync: re-render whenever admin panel saves data from another tab
    window.addEventListener('storage', (e) => {
      if (e.key !== this.storageKey || !e.newValue) return;
      try {
        this.data = JSON.parse(e.newValue);
        window._resumeData = this.data;
        this.render();
      } catch(err) {}
    });
  }

  async loadData() {
    // Bust stale cache when data version changes
    if (localStorage.getItem(this.versionKey) !== this.dataVersion) {
      localStorage.removeItem(this.storageKey);
      localStorage.setItem(this.versionKey, this.dataVersion);
    }

    // Check localStorage first (admin edits)
    const stored = localStorage.getItem(this.storageKey);
    if (stored) {
      try { this.data = JSON.parse(stored); return; } catch(e) {}
    }
    try {
      const res = await fetch('./data/resume.json');
      if (!res.ok) throw new Error('Network error');
      this.data = await res.json();
    } catch(e) {
      console.warn('fetch failed — using built-in fallback data.');
      this.data = this.getFallback();
    }
  }

  render() {
    if (!this.data) return;
    const d = this.data;
    this.renderPersonal(d.personal);
    this.renderSkills(d.skills);
    this.renderExperience(d.experience);
    this.renderProjects(d.projects);
    this.renderEducation(d.education);
    this.renderCertifications(d.certifications);
    this.renderAchievements(d.achievements);
    this.renderContact(d.contact, d.personal);
    this.renderFooterTexts(d.personal);
  }

  /* ── Personal ─────────────────────────────────── */
  renderPersonal(p) {
    if (!p) return;
    // About section text fields
    this._setText('aboutName',     p.name);
    this._setText('aboutDesc',     p.about);
    this._setText('aboutEmail',    p.email);
    this._setText('aboutLocation', p.location);
    this._setText('aboutAvail',    p.availability);

    // Hero subtitle
    this._setText('heroSubtitle',  p.subtitle);

    // Profile image
    const img = document.getElementById('profileImg');
    if (img) {
      if (p.profileImage) img.src = p.profileImage;
      img.alt = p.name || 'Profile';
      img.onerror = () => {
        img.style.display = 'none';
        const ph = document.getElementById('profilePlaceholder');
        if (ph) ph.style.display = 'flex';
      };
    }

    // Typing titles stored for app.js
    if (p.titles) window._heroTitles = p.titles;

    // Resume file
    const rFile = p.resumeFile || '#';
    ['downloadResume','heroResumeBtn'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.href = rFile;
    });
  }

  /* ── Skills ───────────────────────────────────── */
  renderSkills(skills) {
    if (!skills) return;
    const grid = document.getElementById('skillsGrid');
    if (!grid) return;

    const iconMap = {
      'PostgreSQL':       'bi-database-fill',
      'SQL':              'bi-file-earmark-code-fill',
      'Python':           'bi-filetype-py',
      'Linux':            'bi-terminal-fill',
      'ETL Pipelines':    'bi-arrow-repeat',
      'ETL':              'bi-arrow-repeat',
      'Data Warehousing': 'bi-hdd-stack-fill',
      'Git & GitHub':     'bi-git',
      'Git':              'bi-git',
      'Power BI':         'bi-bar-chart-fill',
    };

    grid.innerHTML = skills.map((s, i) => {
      const icon = this._esc(s.icon || iconMap[s.name] || 'bi-star');
      const level = parseInt(s.level) || 0;
      return `
      <div class="skill-card" data-anim="up" style="transition-delay:${(i % 4) * 0.07}s">
        <div class="skill-card-icon"><i class="bi ${icon}"></i></div>
        <div class="skill-card-name">${this._esc(s.name)}</div>
        <div class="skill-bar-row">
          <div class="skill-bar-track">
            <div class="skill-bar-fill" data-width="${level}" style="width:0"></div>
          </div>
          <span class="skill-pct">${level}%</span>
        </div>
      </div>`;
    }).join('');
  }

  /* ── Experience ───────────────────────────────── */
  renderExperience(experience) {
    if (!experience) return;
    const timeline = document.getElementById('experienceTimeline');
    if (!timeline) return;

    // Show first 2 by default; rest are hidden until "View All" clicked
    timeline.innerHTML = experience.map((exp, i) => `
      <div class="exp-item${i >= 2 ? ' exp-hidden' : ''}" data-anim="left" style="transition-delay:${(i % 2) * 0.1}s">
        <div class="exp-year">${this._esc(exp.period || '')}</div>
        <div class="exp-dot"><div class="exp-dot-inner"></div></div>
        <div class="exp-content">
          <div class="exp-role">${this._esc(exp.role)}</div>
          <div class="exp-company">${this._esc(exp.company)}</div>
          <p class="exp-desc">${this._esc(exp.description || '')}</p>
          ${exp.responsibilities?.length ? `
            <ul class="exp-responsibilities">
              ${exp.responsibilities.map(r => `<li>${this._esc(r)}</li>`).join('')}
            </ul>` : ''}
          ${exp.technologies?.length ? `
            <div class="exp-tags">
              ${exp.technologies.map(t => `<span class="exp-tag">${this._esc(t)}</span>`).join('')}
            </div>` : ''}
        </div>
      </div>
    `).join('');
  }

  /* ── Projects ─────────────────────────────────── */
  renderProjects(projects) {
    if (!projects) return;
    const grid    = document.getElementById('projectsGrid');
    const filterBar = document.getElementById('projectFilters');
    if (!grid) return;

    // Filters
    if (filterBar) {
      const cats = ['All', ...new Set(projects.map(p => p.category))];
      filterBar.innerHTML = cats.map((c, i) => `
        <button class="filter-pill${i === 0 ? ' active' : ''}" data-filter="${c}">${c}</button>
      `).join('');
    }

    const gradients = [
      'linear-gradient(135deg,#0a0a14 0%,#0d1a30 100%)',
      'linear-gradient(135deg,#0a140a 0%,#0d2a0d 100%)',
      'linear-gradient(135deg,#140a14 0%,#200d30 100%)',
      'linear-gradient(135deg,#0a1014 0%,#0d2030 100%)',
      'linear-gradient(135deg,#14080a 0%,#300d10 100%)',
      'linear-gradient(135deg,#0a1214 0%,#0d2a30 100%)',
    ];
    const icons = ['bi-arrow-repeat','bi-database-fill','bi-hdd-stack-fill','bi-bar-chart-fill','bi-shield-check-fill','bi-people-fill'];

    grid.innerHTML = projects.map((p, i) => {
      const grad    = this._esc(p.gradient || gradients[i % gradients.length]);
      const icon    = this._esc(p.iconClass || icons[i % icons.length]);
      const github  = this._esc(p.github  || '#');
      const demo    = this._esc(p.demo || p.live || '#');
      return `
      <div class="proj-card" data-category="${this._esc(p.category)}" data-anim="up" style="transition-delay:${(i % 4) * 0.08}s">
        <div class="proj-thumb">
          <div class="proj-thumb-bg" style="background:${grad}"></div>
          <i class="bi ${icon} proj-thumb-icon"></i>
          <div class="proj-thumb-overlay"></div>
          <span class="proj-badge-cat">${this._esc(p.category)}</span>
          <div class="proj-badge-impact">
            <span class="proj-impact-val">${this._esc(p.impact || '')}</span>
            <span class="proj-impact-lbl">${this._esc(p.impactLabel || p.impact_label || '')}</span>
          </div>
        </div>
        <div class="proj-body">
          <div class="proj-title">${this._esc(p.title)}</div>
          <p class="proj-desc">${this._esc(p.description)}</p>
          <div class="proj-tags">
            ${(p.tech || []).map(t => `<span class="proj-tag">${this._esc(t)}</span>`).join('')}
          </div>
          <div class="proj-links">
            <a href="${github}" class="proj-link-icon" target="_blank" rel="noopener noreferrer" title="GitHub" aria-label="View ${this._esc(p.title)} on GitHub">
              <i class="bi bi-github"></i>
            </a>
            <a href="${demo}" class="proj-link-icon" target="_blank" rel="noopener noreferrer" title="Live Demo" aria-label="Live demo for ${this._esc(p.title)}">
              <i class="bi bi-arrow-up-right-square"></i>
            </a>
          </div>
        </div>
      </div>`;
    }).join('');
  }

  /* ── Education ────────────────────────────────── */
  renderEducation(education) {
    if (!education) return;
    const container = document.getElementById('educationContainer');
    if (!container) return;

    const eduIcons = ['bi-mortarboard-fill', 'bi-book-fill', 'bi-pencil-fill'];

    container.innerHTML = education.map((e, i) => `
      <div class="edu-card" data-anim="up" style="transition-delay:${i * 0.1}s">
        <div class="edu-icon-wrap"><i class="bi ${this._esc(eduIcons[i] || 'bi-mortarboard-fill')}"></i></div>
        <div style="flex:1">
          <div class="edu-degree">${this._esc(e.degree)}</div>
          <div class="edu-field">${this._esc(e.field)}</div>
          <div class="edu-meta">
            <span class="edu-meta-chip"><i class="bi bi-building"></i>${this._esc(e.institution)}</span>
            <span class="edu-meta-chip"><i class="bi bi-calendar3"></i>${this._esc(e.period)}</span>
            <span class="edu-meta-chip"><i class="bi bi-geo-alt"></i>${this._esc(e.location)}</span>
            <span class="edu-meta-chip"><i class="bi bi-award"></i>${this._esc(e.grade)}</span>
          </div>
          ${e.description ? `<p style="font-size:13px;color:var(--gray);line-height:1.8;margin-bottom:14px">${this._esc(e.description)}</p>` : ''}
          ${(e.highlights || []).length ? `
          <div class="edu-highlights">
            ${e.highlights.map(h => `
              <div class="edu-highlight"><i class="bi bi-star-fill"></i><span>${this._esc(h)}</span></div>
            `).join('')}
          </div>` : ''}
        </div>
      </div>
    `).join('');
  }

  /* ── Achievements ────────────────────────────── */
  renderAchievements(achievements) {
    if (!achievements || !achievements.length) return;
    const container = document.getElementById('achievementsContainer');
    if (!container) return;
    container.innerHTML = achievements.map((a, i) => `
      <div class="achieve-item" data-anim="up" style="transition-delay:${i * 0.07}s">
        <div class="achieve-icon"><i class="bi bi-trophy-fill"></i></div>
        <div class="achieve-text">${this._esc(a)}</div>
      </div>
    `).join('');
  }

  /* ── Certifications ──────────────────────────── */
  renderCertifications(certs) {
    if (!certs) return;
    const grid = document.getElementById('certGrid');
    if (!grid) return;

    grid.innerHTML = certs.map((c, i) => {
      const name   = this._esc(c.name   || c.label || '');
      const issuer = this._esc(c.issuer || '');
      const year   = this._esc(c.year   || '');
      const icon   = this._esc(c.icon   || 'bi-award');
      const color  = this._esc(c.color  || 'var(--red)');
      return `
      <div class="cert-card" data-anim="up" style="transition-delay:${(i % 3) * 0.1}s;--cert-color:${color}">
        <div class="cert-icon"><i class="bi ${icon}"></i></div>
        <div>
          <div class="cert-name">${name}</div>
          ${issuer ? `<div class="cert-issuer">${issuer}</div>` : ''}
          ${year   ? `<div class="cert-year"><i class="bi bi-calendar3"></i>${year}</div>` : ''}
        </div>
      </div>`;
    }).join('');
  }

  /* ── Contact ──────────────────────────────────── */
  renderContact(contact, personal) {
    const c = contact || {};
    const p = personal || {};
    const email = c.email || p.email || '';
    const phone = c.phone || p.phone || '';
    const loc   = c.location || p.location || '';
    const avail = c.availability || p.availability || '';

    this._setText('contactHeading',    c.heading || 'Contact');
    this._setText('contactSubheading', c.subheading || '');
    this._setText('contactPhone',    phone);
    this._setText('contactLocation', loc);
    this._setText('contactAvail',    avail);

    // Email link
    const emailLink = document.getElementById('contactEmailLink');
    if (emailLink) { emailLink.textContent = email; emailLink.href = 'mailto:' + email; }
  }

  /* ── Footer texts ────────────────────────────── */
  renderFooterTexts(p) {
    if (!p) return;
    this._setText('footerTitle', p.title || 'Data Engineer');
    this._setText('footerEmailText',    p.email    || '');
    this._setText('footerLocationText', p.location || '');
    const fCopy = document.getElementById('footerCopyName');
    if (fCopy) fCopy.textContent = p.name || '';
  }

  /* ── Helpers ──────────────────────────────────── */
  _setText(id, text) {
    const el = document.getElementById(id);
    if (el && text != null) el.textContent = text;
  }

  _esc(str) {
    return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ── Fallback Data ────────────────────────────── */
  getFallback() {
    return {
      personal: {
        name: 'Gulshan Kumar', firstName: 'Gulshan', lastName: 'Kumar', initials: 'GK',
        title: 'Data Engineer',
        titles: ['Data Engineer', 'ETL Specialist', 'Python Developer', 'Automation Engineer', 'SQL Expert'],
        subtitle: 'Building scalable ETL pipelines, data workflows & analytics infrastructure that drive real business impact.',
        about: 'Data Engineer with ~1.2 years of dedicated experience building end-to-end ETL pipelines, data ingestion workflows, and analytics-ready datasets for BI teams. I transitioned from IT Operations → Automation Engineering → Data Engineering within ~2 years, demonstrating rapid upskilling. Skilled in Python (Pandas, NumPy), SQL, Apache Airflow, AWS S3, PostgreSQL, and Power BI. Passionate about building production-ready data solutions that drive meaningful business insights.',
        highlights: [
          'Built and deployed end-to-end ETL pipelines reducing data processing time by ~30%',
          'Optimized complex SQL queries (CTEs, Window Functions) achieving ~20% performance improvement',
          'Automated data workflows saving 5+ hours per week of manual effort',
          'Hands-on with Apache Airflow (DAG orchestration), AWS S3, and Apache Spark',
          'Career progression: Desktop Support → Automation → Data Engineering within ~2 years'
        ],
        email: 'gulshanrajnk@gmail.com', phone: '+91-958-021-5026',
        location: 'Mumbai, India', availability: 'Open to Opportunities',
        profileImage: 'assets/images/profile.PNG',
        resumeFile:   'assets/documents/Gulshan_Kumar_Resume.pdf',
        social: {
          github: 'https://github.com/gulshankumar',
          linkedin: 'https://linkedin.com/in/gulshankumar',
          twitter: '',
          email: 'mailto:gulshanrajnk@gmail.com'
        }
      },
      stats: [
        { value: 3,   suffix: '+', decimals: 0, label: 'Years IT Experience',  icon: 'bi-clock-fill' },
        { value: 10,  suffix: '+', decimals: 0, label: 'Projects Completed',   icon: 'bi-folder-fill' },
        { value: 15,  suffix: '+', decimals: 0, label: 'Technologies',         icon: 'bi-cpu-fill' },
        { value: 100, suffix: '%', decimals: 0, label: 'Client Satisfaction',  icon: 'bi-heart-fill' }
      ],
      skills: [
        { name: 'Python',         icon: 'bi-filetype-py',            level: 88, category: 'Programming' },
        { name: 'SQL',            icon: 'bi-file-earmark-code-fill', level: 90, category: 'Database' },
        { name: 'PostgreSQL',     icon: 'bi-database-fill',          level: 83, category: 'Database' },
        { name: 'ETL Pipelines',  icon: 'bi-arrow-repeat',           level: 88, category: 'Data Engineering' },
        { name: 'Apache Airflow', icon: 'bi-wind',                   level: 72, category: 'Orchestration' },
        { name: 'Power BI',       icon: 'bi-bar-chart-fill',         level: 78, category: 'Analytics' },
        { name: 'AWS S3',         icon: 'bi-cloud-fill',             level: 70, category: 'Cloud' },
        { name: 'Shell / Linux',  icon: 'bi-terminal-fill',          level: 80, category: 'DevOps' }
      ],
      experience: [
        {
          id: 1, company: 'Affix Center', role: 'Data Engineer',
          period: 'Oct 2025 - Present', duration: 'Current',
          location: 'India', type: 'Full-time',
          description: 'Building and deploying end-to-end ETL pipelines using Python and SQL, enabling efficient data ingestion, transformation, and loading across structured data sources for analytics and BI reporting.',
          responsibilities: [
            'Built and deployed end-to-end ETL pipelines using Python and SQL, reducing data processing time by ~30%',
            'Designed scalable data workflows integrating data ingestion from multiple sources into analytics-ready datasets for Power BI dashboards',
            'Optimized complex SQL queries (CTEs, Window Functions, Joins) achieving ~20% improvement in query performance',
            'Implemented robust data quality validation, logging, and monitoring systems to ensure pipeline reliability and data integrity',
            'Automated data processing and reporting workflows, eliminating ~5+ hours of manual effort per week',
            'Developed data models and analytics-ready datasets consumed by BI teams for business reporting and decision-making'
          ],
          technologies: ['Python', 'SQL', 'PostgreSQL', 'ETL', 'Power BI', 'Pandas', 'Data Modeling']
        },
        {
          id: 2, company: 'Netcore Cloud', role: 'Systems Engineer – Automation & Data Operations',
          period: 'Apr 2025 - Oct 2025', duration: '7 months',
          location: 'India', type: 'Full-time',
          description: 'Developed Python, PowerShell, and Shell automation scripts that streamlined cross-platform data operations across Windows, Linux, and macOS environments.',
          responsibilities: [
            'Developed Python, PowerShell, and Shell automation scripts streamlining cross-platform data operations, reducing manual intervention by ~40%',
            'Automated CSV-based data processing pipelines and built reporting dashboards for faster operational insights',
            'Processed and analyzed system-generated log data for monitoring and operational analysis, improving incident detection response time',
            'Designed automation workflows for OS patch scheduling, system restarts, and application deployment',
            'Monitored enterprise infrastructure using Zabbix, performing log data analysis and proactive alerting to minimize downtime'
          ],
          technologies: ['Python', 'PowerShell', 'Shell Scripting', 'Zabbix', 'Linux', 'CSV Processing', 'Git']
        },
        {
          id: 3, company: 'Epigeneres Biotech Pvt Ltd', role: 'IT Executive – System & Monitoring Operations',
          period: 'Mar 2023 - Mar 2025', duration: '2 years',
          location: 'India', type: 'Full-time',
          description: 'Managed Windows Server environments and enterprise networks, ensuring 99%+ uptime for critical business systems while contributing to automation and data workflows.',
          responsibilities: [
            'Managed Windows Server environments and enterprise networks, ensuring 99%+ uptime for critical business systems',
            'Supported system data processing workflows and operational reporting for performance tracking and compliance audits',
            'Assisted in building automation scripts for system monitoring, reducing manual monitoring effort and improving response times',
            'Maintained data security and compliance standards across enterprise systems'
          ],
          technologies: ['Windows Server', 'Networking', 'Automation Scripts', 'Monitoring', 'Compliance']
        },
        {
          id: 4, company: 'Thoughtsol InfoTech', role: 'Desktop Support Engineer',
          period: 'Jun 2022 - Feb 2023', duration: '9 months',
          location: 'India', type: 'Full-time',
          description: 'Provided Level-1/2 technical support for Windows/Linux systems across enterprise environments. Managed user accounts and access control via Active Directory.',
          responsibilities: [
            'Provided Level-1/2 technical support for Windows/Linux systems across enterprise environments',
            'Managed user accounts and access control via Active Directory',
            'Supported system monitoring and troubleshooting workflows'
          ],
          technologies: ['Windows', 'Linux', 'Active Directory', 'Troubleshooting']
        }
      ],
      projects: [
        {
          id: 1, title: 'Global Banking Data ETL Pipeline',
          description: 'Architected a multi-source ETL pipeline using Python and SQL to ingest, transform, and integrate banking data from heterogeneous sources into a centralized data store. Applied Pandas-based transformation with robust data quality validation, error logging, and workflow tracking.',
          tech: ['Python', 'SQL', 'Pandas', 'ETL', 'Data Quality', 'Batch Processing'],
          github: 'https://github.com/gulshankumar', demo: '#',
          gradient: 'linear-gradient(135deg,#0a0a14 0%,#0d1a30 100%)',
          iconClass: 'bi-bank', impact: '~30%', impactLabel: 'Faster Processing',
          category: 'Data Engineering', featured: true
        },
        {
          id: 2, title: 'AD Self-Service Password Reset – Python Automation',
          description: 'Built a Python-based automation tool with LDAP authentication to automate IT help desk password reset — a high-frequency manual process. Implemented secure audit logging and monitoring to track all automation actions for compliance and operational visibility.',
          tech: ['Python', 'LDAP', 'Active Directory', 'Automation', 'Audit Logging'],
          github: 'https://github.com/gulshankumar', demo: '#',
          gradient: 'linear-gradient(135deg,#140a0a 0%,#2a0d0d 100%)',
          iconClass: 'bi-shield-lock-fill', impact: '~40%', impactLabel: 'Ticket Reduction',
          category: 'Automation', featured: true
        },
        {
          id: 3, title: 'ETL Data Pipeline – Affix Center',
          description: 'Designed scalable data ingestion workflows integrating data from multiple structured sources, applying transformation logic and loading into analytics-ready datasets consumed by Power BI dashboards for business decision-making.',
          tech: ['Python', 'SQL', 'PostgreSQL', 'Power BI', 'ETL', 'Pandas'],
          github: '#', demo: '#',
          gradient: 'linear-gradient(135deg,#0a140a 0%,#0d2a0d 100%)',
          iconClass: 'bi-arrow-repeat', impact: '5+', impactLabel: 'Hours Saved/Week',
          category: 'Data Engineering', featured: false
        },
        {
          id: 4, title: 'CSV Automation & Reporting Dashboard',
          description: 'Automated CSV-based data processing pipelines at Netcore Cloud and built reporting dashboards enabling faster access to operational insights for stakeholders across Windows, Linux, and macOS environments.',
          tech: ['Python', 'PowerShell', 'CSV', 'Shell Scripting', 'Reporting'],
          github: '#', demo: '#',
          gradient: 'linear-gradient(135deg,#0a1014 0%,#0d2030 100%)',
          iconClass: 'bi-file-earmark-bar-graph-fill', impact: '~40%', impactLabel: 'Manual Work Reduced',
          category: 'Automation', featured: false
        }
      ],
      education: [
        {
          id: 1, degree: 'Bachelor of Computer Applications', field: 'Computer Science',
          institution: 'TMV University', location: 'Pune, India',
          period: '05/2023 – 2025', grade: 'Pursuing',
          description: 'Currently pursuing BCA in Computer Science with focus on data systems, programming, and software engineering principles.',
          highlights: [
            'Focus areas: Data Structures, Database Management Systems, Python Programming',
            'Concurrent professional experience in Data Engineering alongside academics'
          ]
        },
        {
          id: 2, degree: 'Higher Secondary Certificate (HSC)', field: 'XII — Science',
          institution: 'UP Board', location: 'India',
          period: '04/2017 – 05/2019', grade: '51%',
          description: 'Completed Class XII from UP Board, India.',
          highlights: ['Percentage: 51%']
        },
        {
          id: 3, degree: 'Secondary School Certificate (SSC)', field: 'X — General',
          institution: 'SSC School – UP Board', location: 'India',
          period: '05/2015 – 05/2017', grade: '8.5 CGPA',
          description: 'Completed Class X from UP Board, India.',
          highlights: ['CGPA: 8.5 — Strong academic foundation']
        }
      ],
      certifications: [
        { id: 1, name: 'IBM Data Engineering Professional Certificate', issuer: 'IBM / Coursera', year: '2024', icon: 'bi-award-fill',       color: '#0062FF', credential: 'IBM-DE-PROF' },
        { id: 2, name: 'Hardware & Networking',                          issuer: 'Jetking Institute', year: '2022', icon: 'bi-hdd-network-fill', color: '#FF2B2B', credential: 'JETKING-HN-2022' }
      ],
      achievements: [
        'Improved SQL query performance by ~20%, reducing report generation time in production environments',
        'Built and deployed end-to-end ETL pipelines, reducing data processing time by ~30%',
        'Automated data workflows and reporting tasks, saving 5+ hours per week of manual effort',
        'Successfully transitioned career from Desktop Support → Automation → Data Engineering within ~2 years',
        'Developed scalable data pipelines and analytics datasets used for business reporting (Power BI)',
        'Hands-on experience with Apache Airflow (DAG workflows) and AWS S3, building production-ready solutions'
      ],
      contact: {
        heading: "Let's Work Together",
        subheading: "I'm open to new opportunities in Data Engineering. Let's build something amazing together!",
        email: 'gulshanrajnk@gmail.com',
        phone: '+91-958-021-5026',
        location: 'Mumbai, India',
        availability: 'Open to Opportunities — Can relocate to Delhi NCR / Noida / Gurgaon'
      }
    };
  }
}

window.ResumeRenderer = ResumeRenderer;
