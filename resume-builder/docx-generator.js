'use strict';

/* ================================================================
   DOCX-GENERATOR.JS
   Generates a Word-compatible .doc file via the HTML→Word trick.

   Rules for Word HTML compatibility:
   ✓ Use <table> for ALL multi-column layouts (no flex/grid)
   ✓ Use <table> for bullet indentation (text-indent ignored by Word)
   ✓ All styles inline (Word ignores many class-based styles)
   ✓ Use pt units (Word respects pt but not rem/em in HTML mode)
   ✓ No font-variant:small-caps (Word HTML ignores it)
   ✓ No display:flex or display:grid
   ✓ Explicit column widths on every table cell
   ================================================================ */

const DOCXGen = {

  download(data) {
    const d    = data || window._resumeData;
    if (!d) { alert('Resume data not loaded yet.'); return; }
    const html = this._build(d);
    const blob = new Blob(['﻿' + html], { type: 'application/msword;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = (d.personal?.name || 'Resume').replace(/\s+/g, '_') + '_Resume.doc';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  /* ── Escape for safe HTML output ─────────────────────────── */
  _e(s) {
    return String(s || '')
      .replace(/&/g,  '&amp;')
      .replace(/</g,  '&lt;')
      .replace(/>/g,  '&gt;')
      .replace(/"/g,  '&quot;')
      .replace(/→/g,  '&#8594;')
      .replace(/–/g,  '&#8211;')
      .replace(/—/g,  '&#8212;');
  },

  /* ── Section heading (bold uppercase, bottom border via table) ── */
  _sec(title) {
    /* Word ignores border-bottom on <p>; a 1-row table with bottom border works */
    return `
<table style="width:100%;border-collapse:collapse;margin:10pt 0 4pt;">
  <tr>
    <td style="font-family:Arial,sans-serif;font-size:9.5pt;font-weight:bold;
      text-transform:uppercase;letter-spacing:0.5pt;color:#000;
      border-bottom:1pt solid #000;padding:0 0 1.5pt;">
      ${title}
    </td>
  </tr>
</table>`;
  },

  /* ── Two-column row (institution+location, role+date) ─────── */
  /* leftW = left column width %; rightW = right column width %  */
  _row(leftHTML, rightHTML, fontSize, bold, leftW, rightW) {
    const fs = fontSize || '9.5pt';
    const fw = bold     ? 'bold'   : 'normal';
    const lw = leftW   || '65%';
    const rw = rightW  || '35%';
    return `
<table style="width:100%;border-collapse:collapse;margin:0;padding:0;">
  <tr>
    <td style="font-family:Arial,sans-serif;font-size:${fs};font-weight:${fw};
      color:#000;padding:0;vertical-align:baseline;width:${lw};">${leftHTML}</td>
    <td style="font-family:Arial,sans-serif;font-size:${fs};font-weight:${fw};
      color:#000;padding:0 0 0 6pt;text-align:right;white-space:nowrap;
      vertical-align:baseline;width:${rw};">${rightHTML}</td>
  </tr>
</table>`;
  },

  /* ── Bullet item — table gives reliable hanging-indent in Word ── */
  _bullet(text, fontSize) {
    const fs = fontSize || '9.5pt';
    return `
<table style="width:100%;border-collapse:collapse;margin:0 0 1.5pt;">
  <tr>
    <td style="font-family:Arial,sans-serif;font-size:${fs};color:#000;
      padding:0;vertical-align:top;width:16pt;">&#9679;</td>
    <td style="font-family:Arial,sans-serif;font-size:${fs};color:#000;
      padding:0;vertical-align:top;line-height:1.4;">${text}</td>
  </tr>
</table>`;
  },

  _bullets(arr, fontSize) {
    return (arr || []).map(b => this._bullet(this._e(b), fontSize)).join('');
  },

  /* ── Skill line — bullet + bold category + items ──────────── */
  _skillRow(catName, items) {
    return `
<table style="width:100%;border-collapse:collapse;margin:0 0 2pt;">
  <tr>
    <td style="font-family:Arial,sans-serif;font-size:9.5pt;color:#000;
      padding:0;vertical-align:top;width:16pt;">&#9679;</td>
    <td style="font-family:Arial,sans-serif;font-size:9.5pt;color:#000;
      padding:0;vertical-align:top;line-height:1.4;">
      <b>${this._e(catName)}:</b> ${this._e(items)}
    </td>
  </tr>
</table>`;
  },

  /* ── Main document builder ────────────────────────────────── */
  _build(d) {
    const p  = d.personal || {};
    const li = p.linkedin || {};
    const gh = p.github   || {};

    /* Contact line */
    const contactParts = [
      p.location && this._e(p.location),
      p.phone    && this._e(p.phone),
      p.email    && `<a href="mailto:${this._e(p.email)}" style="color:#1155CC;">${this._e(p.email)}</a>`,
      li.label   && `<a href="${this._e(li.url)}" style="color:#1155CC;">${this._e(li.label)}</a>`,
      gh.label   && `<a href="${this._e(gh.url)}" style="color:#1155CC;">${this._e(gh.label)}</a>`
    ].filter(Boolean).join(' | ');

    /* Education */
    const eduHTML = (d.education || []).map(e => `
${this._row(`<b>${this._e(e.institution)}</b>`, `<b>${this._e(e.location)}</b>`, '10pt', false, '62%', '38%')}
${this._row(this._e(e.degree), this._e(e.period), '9.5pt', false, '62%', '38%')}
<p style="margin:0 0 2pt;"></p>`).join('');

    /* Experience */
    const expHTML = (d.experience || []).map(e => `
${this._row(
  `<b>${this._e(e.role)}</b> | <b>${this._e(e.company)}</b>`,
  `<b>${this._e(e.period)}</b>`,
  '10pt', false, '60%', '40%'
)}
${this._bullets(e.bullets)}
<p style="margin:0 0 5pt;"></p>`).join('');

    /* Skills */
    const skillsHTML = (d.skillCategories || []).map(s =>
      this._skillRow(s.name, s.items)
    ).join('') + '<p style="margin:0 0 2pt;"></p>';

    /* Projects */
    const projHTML = (d.projects || []).map(pr => `
<p style="font-family:Arial,sans-serif;font-size:10pt;font-weight:bold;color:#000;margin:0 0 2pt;">
  ${this._e(pr.title)}${pr.github
    ? ` | <a href="${this._e(pr.github)}" style="color:#1155CC;font-weight:normal;">Github</a>`
    : ''}
</p>
${this._bullets(pr.bullets)}
<p style="margin:0 0 4pt;"></p>`).join('');

    /* Simple bullet lists */
    const achHTML  = this._bullets(d.achievements)  + '<p style="margin:0 0 2pt;"></p>';
    const certHTML = this._bullets(d.certifications) + '<p style="margin:0 0 2pt;"></p>';
    const hlHTML   = this._bullets(d.keyHighlights);

    return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8">
<title>${this._e(p.name)} Resume</title>
<!--[if gte mso 9]>
<xml>
  <w:WordDocument>
    <w:View>Print</w:View>
    <w:Zoom>100</w:Zoom>
    <w:DoNotOptimizeForBrowser/>
  </w:WordDocument>
</xml><![endif]-->
<style>
  @page WordSection1 {
    size: 21cm 29.7cm;
    margin: 2.54cm 2.54cm 2.54cm 2.54cm;
  }
  div.WordSection1 { page: WordSection1; }
  body {
    font-family: Arial, 'Helvetica Neue', Helvetica, sans-serif;
    font-size: 10pt;
    color: #000;
    line-height: 1.38;
  }
  table { border-collapse: collapse; }
  td    { padding: 0; }
  p     { margin: 0; padding: 0; }
  a     { color: #1155CC; text-decoration: none; }
</style>
</head>
<body>
<div class="WordSection1">

<!-- Name -->
<p style="font-family:Arial,sans-serif;font-size:26pt;font-weight:700;
  color:#000;line-height:1.05;margin:0 0 5pt;">${this._e(p.name)}</p>

<!-- Contact -->
<p style="font-family:Arial,sans-serif;font-size:9.5pt;color:#000;
  line-height:1.4;margin:0 0 10pt;">${contactParts}</p>

<!-- Education -->
${this._sec('Education')}
${eduHTML}

<!-- Experience -->
${this._sec('Experience')}
${expHTML}

<!-- Skills -->
${this._sec('Skills')}
${skillsHTML}

<!-- Projects -->
${this._sec('Projects')}
${projHTML}

<!-- Achievements -->
${this._sec('Achievements')}
${achHTML}

<!-- Certifications -->
${this._sec('Certifications')}
${certHTML}

<!-- Key Highlights -->
${this._sec('Key Highlights')}
${hlHTML}

</div>
</body>
</html>`;
  }
};

window.DOCXGen = DOCXGen;
