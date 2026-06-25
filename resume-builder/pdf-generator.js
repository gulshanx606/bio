'use strict';

/* ================================================================
   PDF-GENERATOR.JS
   Triggers the browser's print dialog on the current page.
   The toolbar and all screen-only elements are hidden via
   @media print in resume.css.
   Browser: File → Print → Destination: Save as PDF → A4
   ================================================================ */

const PDFGen = {
  download() {
    /* Set document title so the PDF filename defaults to the candidate's name */
    const name = (window._resumeData?.personal?.name || 'Resume').replace(/\s+/g, '_');
    const prev  = document.title;
    document.title = name + '_Resume';
    window.print();
    /* Restore title after print dialog closes */
    setTimeout(() => { document.title = prev; }, 2000);
  }
};

window.PDFGen = PDFGen;
