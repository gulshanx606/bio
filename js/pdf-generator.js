/* ================================================
   PDF GENERATOR — Print & Download Resume
   ================================================ */
'use strict';

const PDFGenerator = {
  /* Open dynamic resume HTML in a new window and trigger print-to-PDF */
  downloadPDF(data) {
    const d = data || window._resumeData;
    if (!d) { alert('Resume data not loaded yet.'); return; }

    const html = this._buildPrintHTML(d);
    const win  = window.open('', '_blank', 'width=900,height=750');
    if (!win) { alert('Please allow popups in your browser to download the PDF.'); return; }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); }, 600);
  },

  /* Build and download the .doc file inline */
  async downloadDOCX(data) {
    const d = data || window._resumeData;
    if (!d) { alert('Resume data not loaded yet.'); return; }

    const html = this._buildWordHTML(d);
    const blob = new Blob(['﻿' + html], { type: 'application/msword;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'Gulshan_Kumar_Resume.doc';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  /* ── Print-to-PDF HTML — matches resume-template.html format exactly ── */
  _buildPrintHTML(d) {
    const p   = d.personal || {};
    const liObj = p.linkedin || null;
    const ghObj = p.github   || null;
    const s   = p.social || {};

    const esc = str => String(str || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/→/g, '&#8594;').replace(/–/g, '&#8211;').replace(/—/g, '&#8212;');

    /* Contact link helpers — support both object {url,label} and plain string */
    const liUrl   = (liObj && liObj.url)   || s.linkedin || '';
    const liLabel = (liObj && liObj.label) || liUrl.replace(/^https?:\/\//, '');
    const ghUrl   = (ghObj && ghObj.url)   || s.github   || '';
    const ghLabel = (ghObj && ghObj.label) || ghUrl.replace(/^https?:\/\//, '');

    const link = 'color:#1155CC;text-decoration:none;';

    const contactParts = [
      p.location && esc(p.location),
      p.phone    && esc(p.phone),
      p.email    && `<a style="${link}" href="mailto:${esc(p.email)}">${esc(p.email)}</a>`,
      liLabel    && `<a style="${link}" href="${esc(liUrl)}" target="_blank">${esc(liLabel)}</a>`,
      ghLabel    && `<a style="${link}" href="${esc(ghUrl)}" target="_blank">${esc(ghLabel)}</a>`
    ].filter(Boolean).join(' | ');

    /* Shared inline styles */
    const S = {
      tbl:    'width:100%;border-collapse:collapse;margin:0;padding:0;',
      tdL:    'padding:0;vertical-align:baseline;',
      tdR:    'padding:0;text-align:right;white-space:nowrap;vertical-align:baseline;width:36%;',
      instL:  'font-size:10pt;font-weight:700;color:#000;',
      instR:  'font-size:10pt;font-weight:700;color:#000;',
      subL:   'font-size:9.5pt;font-weight:400;color:#000;',
      subR:   'font-size:9.5pt;font-weight:400;color:#000;',
      expR:   'font-size:10pt;font-weight:700;color:#000;',
      expDate:'font-size:9.5pt;font-weight:700;color:#000;',
      ul:     'margin:3pt 0 0 0;padding-left:18pt;list-style-type:disc;',
      li:     'font-size:9.5pt;line-height:1.4;color:#000;margin-bottom:1.5pt;',
      skList: 'list-style:none;margin:0;padding:0;',
      skItem: 'font-size:9.5pt;line-height:1.4;color:#000;margin-bottom:2pt;',
      skBlt:  'font-size:7.5pt;margin-right:6pt;vertical-align:top;display:inline-block;margin-top:1.5pt;',
      skCat:  'font-weight:700;',
    };

    const secTitle = 'display:block;font-family:Arial,sans-serif;font-size:9.5pt;font-weight:700;font-variant:small-caps;letter-spacing:0.4px;color:#000;border-bottom:1px solid #000;padding-bottom:1.5pt;margin:8pt 0 4pt;';

    const sec = (title, body) =>
      `<div style="margin-bottom:6pt;"><span style="${secTitle}">${title}</span>${body}</div>`;

    const simpleList = arr => {
      if (!arr || !arr.length) return '';
      return `<ul style="${S.ul}">${(arr).map(i => `<li style="${S.li}">${esc(String(i))}</li>`).join('')}</ul>`;
    };

    /* Education */
    const eduHTML = (d.education || []).map(e => `
<table style="${S.tbl}margin-bottom:3pt;">
  <tr>
    <td style="${S.tdL}${S.instL}">${esc(e.institution)}</td>
    <td style="${S.tdR}${S.instR}">${esc(e.location || '')}</td>
  </tr>
  <tr>
    <td style="${S.tdL}${S.subL}">${e.degreeHtml || esc(e.degree + (e.field ? ' | ' + e.field : ''))}</td>
    <td style="${S.tdR}${S.subR}">${esc(e.period)}</td>
  </tr>
</table>`).join('');

    /* Experience — use bullets[] if present, else responsibilities[] */
    const expHTML = (d.experience || []).map(e => `
<div style="margin-bottom:8pt;">
  <table style="${S.tbl}margin-bottom:2pt;">
    <tr>
      <td style="${S.tdL}${S.expR}"><b>${esc(e.role)}</b> | <b>${esc(e.company)}</b></td>
      <td style="${S.tdR}${S.expDate}"><b>${esc(e.period)}</b></td>
    </tr>
  </table>
  <ul style="${S.ul}">${(e.bullets || e.responsibilities || []).map(b => `<li style="${S.li}">${esc(b)}</li>`).join('')}</ul>
</div>`).join('');

    /* Skills — prefer skillCategories[] if present; fall back to grouping skills[] by category */
    let skillsHTML;
    if (d.skillCategories && d.skillCategories.length) {
      skillsHTML = `<ul style="${S.skList}">
${d.skillCategories.map(s => `  <li style="${S.skItem}">
    <span style="${S.skBlt}">&#9679;</span>
    <span><span style="${S.skCat}">${esc(s.name)}:</span> ${esc(s.items)}</span>
  </li>`).join('')}
</ul>`;
    } else {
      const byCat = {};
      (d.skills || []).forEach(sk => {
        const c = sk.category || 'General';
        if (!byCat[c]) byCat[c] = [];
        byCat[c].push(sk.level ? `${sk.name} (${sk.level}%)` : sk.name);
      });
      skillsHTML = Object.keys(byCat).length ? `<ul style="${S.skList}">
${Object.entries(byCat).map(([cat, names]) => `  <li style="${S.skItem}">
    <span style="${S.skBlt}">&#9679;</span>
    <span><span style="${S.skCat}">${esc(cat)}:</span> ${esc(names.join(', '))}</span>
  </li>`).join('')}
</ul>` : '';
    }

    /* Projects — use bullets[] if present, else wrap description as single bullet */
    const projHTML = (d.projects || []).map(pr => `
<div style="margin-bottom:5pt;">
  <div style="font-size:10pt;font-weight:700;color:#000;margin-bottom:2pt;">
    ${esc(pr.title)}${pr.github && pr.github !== '#'
      ? ` | <a style="${link}font-weight:400;" href="${esc(pr.github)}" target="_blank">Github</a>`
      : ''}
  </div>
  <ul style="${S.ul}">${(pr.bullets || (pr.description ? [pr.description] : [])).map(b => `<li style="${S.li}">${esc(b)}</li>`).join('')}</ul>
</div>`).join('');

    /* Certifications — support both string[] and object[] */
    const certList = (d.certifications || []).map(c =>
      typeof c === 'string' ? c : (c.label || (c.name + (c.issuer ? ' – ' + c.issuer : '')))
    );
    const certHTML = simpleList(certList);

    /* Key Highlights */
    const hlHTML = simpleList(d.keyHighlights || p.highlights);

    /* Achievements */
    const achHTML = simpleList(d.achievements);

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${esc(p.name)} Resume</title>
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body {
  font-family: Arial, sans-serif;
  font-size: 10pt;
  color: #000;
  line-height: 1.38;
  padding: 2.54cm 2.54cm 2.54cm 2.54cm;
  max-width: 21cm;
  margin: 0 auto;
  background: #fff;
}
a { color:#1155CC; text-decoration:none; }
@media print {
  body { padding: 0; }
  @page { margin: 2.54cm 2.54cm 2.54cm 2.54cm; size: A4 portrait; }
}
</style>
</head>
<body>
<span style="font-family:Arial,sans-serif;font-size:26pt;font-weight:700;line-height:1.05;color:#000;margin:0 0 5pt;display:block;">${esc(p.name)}</span>
<span style="font-family:Arial,sans-serif;font-size:9.5pt;color:#000;line-height:1.4;margin:0 0 12pt;display:block;">${contactParts}</span>
${sec('Education',     eduHTML)}
${sec('Experience',    expHTML)}
${sec('Skills',        skillsHTML)}
${sec('Projects',      projHTML)}
${sec('Achievements',  achHTML)}
${sec('Certifications',certHTML)}
${hlHTML ? sec('Key Highlights', hlHTML) : ''}
</body>
</html>`;
  },

  _buildWordHTML(d) {
    const p     = d.personal || {};
    const liObj = p.linkedin || null;
    const ghObj = p.github   || null;
    const s     = p.social   || {};

    const esc = str => String(str || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/→/g, '&#8594;').replace(/–/g, '&#8211;').replace(/—/g, '&#8212;');

    const liUrl   = (liObj && liObj.url)   || s.linkedin || '';
    const liLabel = (liObj && liObj.label) || liUrl.replace(/^https?:\/\//, '');
    const ghUrl   = (ghObj && ghObj.url)   || s.github   || '';
    const ghLabel = (ghObj && ghObj.label) || ghUrl.replace(/^https?:\/\//, '');

    const contactParts = [
      p.location && esc(p.location),
      p.phone    && esc(p.phone),
      p.email    && `<a href="mailto:${esc(p.email)}" style="color:#1155CC;">${esc(p.email)}</a>`,
      liLabel    && `<a href="${esc(liUrl)}" style="color:#1155CC;">${esc(liLabel)}</a>`,
      ghLabel    && `<a href="${esc(ghUrl)}" style="color:#1155CC;">${esc(ghLabel)}</a>`
    ].filter(Boolean).join(' | ');

    const sec = title => `
<table style="width:100%;border-collapse:collapse;margin:10pt 0 4pt;">
  <tr><td style="font-family:Arial,sans-serif;font-size:9.5pt;font-weight:bold;text-transform:uppercase;
    letter-spacing:0.5pt;color:#000;border-bottom:1pt solid #000;padding:0 0 1.5pt;">${title}</td></tr>
</table>`;

    const twoCol = (l, r, lw) => `
<table style="width:100%;border-collapse:collapse;margin:0;">
  <tr>
    <td style="font-family:Arial,sans-serif;font-size:10pt;color:#000;padding:0;vertical-align:baseline;width:${lw||'64%'};">${l}</td>
    <td style="font-family:Arial,sans-serif;font-size:10pt;color:#000;padding:0 0 0 6pt;text-align:right;white-space:nowrap;vertical-align:baseline;">${r}</td>
  </tr>
</table>`;

    const bul = text => `
<table style="width:100%;border-collapse:collapse;margin:0 0 1.5pt;">
  <tr>
    <td style="font-family:Arial,sans-serif;font-size:9.5pt;color:#000;padding:0;vertical-align:top;width:16pt;">&#9679;</td>
    <td style="font-family:Arial,sans-serif;font-size:9.5pt;color:#000;padding:0;vertical-align:top;line-height:1.4;">${text}</td>
  </tr>
</table>`;

    const buls = arr => (arr || []).map(b => bul(esc(String(b)))).join('');

    /* Education — use degreeHtml if present */
    const eduHTML = (d.education || []).map(e => `
${twoCol(`<b>${esc(e.institution)}</b>`, `<b>${esc(e.location || '')}</b>`)}
${twoCol(e.degreeHtml || esc(e.degree + (e.field ? ' | ' + e.field : '')), esc(e.period))}
<p style="margin:0 0 2pt;"></p>`).join('');

    /* Experience — use bullets[] if present, else responsibilities[] */
    const expHTML = (d.experience || []).map(e => `
${twoCol(`<b>${esc(e.role)}</b> | <b>${esc(e.company)}</b>`, `<b>${esc(e.period)}</b>`)}
${buls(e.bullets || e.responsibilities)}
<p style="margin:0 0 5pt;"></p>`).join('');

    /* Skills — use skillCategories[] if present, else group skills[] */
    let skillsHTML;
    if (d.skillCategories && d.skillCategories.length) {
      skillsHTML = d.skillCategories.map(sk => `
<table style="width:100%;border-collapse:collapse;margin:0 0 2pt;">
  <tr>
    <td style="font-family:Arial,sans-serif;font-size:9.5pt;color:#000;padding:0;vertical-align:top;width:16pt;">&#9679;</td>
    <td style="font-family:Arial,sans-serif;font-size:9.5pt;color:#000;padding:0;vertical-align:top;line-height:1.4;"><b>${esc(sk.name)}:</b> ${esc(sk.items)}</td>
  </tr>
</table>`).join('') + '<p style="margin:0 0 2pt;"></p>';
    } else {
      const byCat = {};
      (d.skills || []).forEach(sk => {
        const c = sk.category || 'General';
        if (!byCat[c]) byCat[c] = [];
        byCat[c].push(sk.name);
      });
      skillsHTML = Object.entries(byCat).map(([cat, names]) => `
<table style="width:100%;border-collapse:collapse;margin:0 0 2pt;">
  <tr>
    <td style="font-family:Arial,sans-serif;font-size:9.5pt;color:#000;padding:0;vertical-align:top;width:16pt;">&#9679;</td>
    <td style="font-family:Arial,sans-serif;font-size:9.5pt;color:#000;padding:0;vertical-align:top;line-height:1.4;"><b>${esc(cat)}:</b> ${esc(names.join(', '))}</td>
  </tr>
</table>`).join('') + '<p style="margin:0 0 2pt;"></p>';
    }

    /* Projects — use bullets[] if present, else wrap description */
    const projHTML = (d.projects || []).map(pr => `
<p style="font-family:Arial,sans-serif;font-size:10pt;font-weight:bold;color:#000;margin:0 0 2pt;">
  ${esc(pr.title)}${pr.github && pr.github !== '#' ? ` | <a href="${esc(pr.github)}" style="color:#1155CC;font-weight:normal;">Github</a>` : ''}
</p>
${buls(pr.bullets || (pr.description ? [pr.description] : []))}
<p style="margin:0 0 4pt;"></p>`).join('');

    /* Certifications — support both object[] and string[] */
    const certList = (d.certifications || []).map(c =>
      typeof c === 'string' ? c : (c.label || (c.name + (c.issuer ? ' – ' + c.issuer : '')))
    );
    const certHTML = buls(certList) + '<p style="margin:0 0 2pt;"></p>';

    const achHTML = buls(d.achievements) + '<p style="margin:0 0 2pt;"></p>';
    const hlHTML  = buls(d.keyHighlights || p.highlights);

    return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8">
<title>${esc(p.name)} Resume</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom>
<w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->
<style>
  @page WordSection1 { size:21cm 29.7cm; margin:2.54cm 2.54cm 2.54cm 2.54cm; }
  div.WordSection1 { page:WordSection1; }
  body { font-family:Arial,sans-serif; font-size:10pt; color:#000; line-height:1.38; }
  table { border-collapse:collapse; } td { padding:0; } p { margin:0; padding:0; }
  a { color:#1155CC; text-decoration:none; }
</style>
</head>
<body>
<div class="WordSection1">
<p style="font-family:Arial,sans-serif;font-size:26pt;font-weight:700;color:#000;line-height:1.05;margin:0 0 5pt;">${esc(p.name)}</p>
<p style="font-family:Arial,sans-serif;font-size:9.5pt;color:#000;line-height:1.4;margin:0 0 10pt;">${contactParts}</p>
${sec('Education')}${eduHTML}
${sec('Experience')}${expHTML}
${sec('Skills')}${skillsHTML}
${sec('Projects')}${projHTML}
${sec('Achievements')}${achHTML}
${sec('Certifications')}${certHTML}
${hlHTML ? sec('Key Highlights') + hlHTML : ''}
</div>
</body>
</html>`;
  }
};

window.PDFGenerator = PDFGenerator;

/* ── Format Picker Controller ───────────────────── */
const ResumeFormatPicker = {
  _anchor: null,

  show(triggerEl) {
    this._anchor = triggerEl;
    const drop = document.getElementById('resumePickerDropdown');
    const overlay = document.getElementById('resumePickerOverlay');
    if (!drop || !overlay) return;

    // Position dropdown below the trigger button
    const rect = triggerEl.getBoundingClientRect();
    drop.style.top  = (rect.bottom + 8) + 'px';
    drop.style.left = Math.max(8, rect.left) + 'px';

    // Make sure it doesn't overflow right edge
    drop.style.display = 'block';
    overlay.style.display = 'block';
    const dropRect = drop.getBoundingClientRect();
    if (dropRect.right > window.innerWidth - 8) {
      drop.style.left = (window.innerWidth - dropRect.width - 8) + 'px';
    }
  },

  close() {
    const drop = document.getElementById('resumePickerDropdown');
    const overlay = document.getElementById('resumePickerOverlay');
    if (drop)    drop.style.display = 'none';
    if (overlay) overlay.style.display = 'none';
    this._anchor = null;
  },

  pick(format) {
    this.close();
    const data = window._resumeData;
    if (format === 'pdf')  PDFGenerator.downloadPDF(data);
    if (format === 'word') PDFGenerator.downloadDOCX(data);
  }
};

window.ResumeFormatPicker = ResumeFormatPicker;
