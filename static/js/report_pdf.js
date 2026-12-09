// Shared A4 PDF export for the report pages (summary report, product
// breakdown). Needs html2canvas and jsPDF loaded on the page; savePdf alone
// only needs an already-built jsPDF document.
window.ReportPdf = (() => {
    // In the desktop app, a normal browser-style download (pdf.save())
    // routinely does nothing in the embedded webview — no error, no file.
    // window.pywebview.api is only present there, so route through a real
    // native Save dialog in that case; a plain browser tab falls through
    // to the regular download unchanged.
    async function savePdf(pdf, filename) {
        if (window.pywebview && window.pywebview.api && window.pywebview.api.save_pdf_file) {
            const dataUri = pdf.output('datauristring');
            const result = await window.pywebview.api.save_pdf_file(dataUri, filename);
            if (result && result.status === 'error' && window.AppFeedback) {
                AppFeedback.toast('Could not save PDF: ' + result.message, 'danger');
            }
            return;
        }
        pdf.save(filename);
    }

    // Splits the report into A4-page-tall slices (in CSS px from the top of
    // `element`), cutting only where no table row or keep-together block
    // straddles the line, so a page never ends halfway through a row. Like
    // printing, a table that runs onto the next page gets its heading row
    // repeated there, so that page reserves room for it (`carried`).
    function findPageSlices(element, pageHeightPx) {
        const origin = element.getBoundingClientRect();
        const rectOf = (el) => {
            const rect = el.getBoundingClientRect();
            return { top: rect.top - origin.top, bottom: rect.bottom - origin.top,
                     left: rect.left - origin.left, width: rect.width };
        };
        const blocks = Array.from(element.querySelectorAll('tbody tr, .keep-together')).map(rectOf);
        const tables = Array.from(element.querySelectorAll('table'))
            .filter(table => table.tHead && table.tBodies.length)
            .map(table => ({ head: rectOf(table.tHead), body: rectOf(table.tBodies[0]) }));
        const isSafeCut = (y) => !blocks.some(b => b.top < y - 0.5 && b.bottom > y + 0.5);
        const totalHeight = element.scrollHeight;

        const slices = [];
        let start = 0;
        let carried = [];
        for (;;) {
            const headerHeight = Math.max(0, ...carried.map(t => t.head.bottom - t.head.top));
            const available = pageHeightPx - headerHeight;
            if (totalHeight - start <= available) {
                slices.push({ top: start, bottom: totalHeight, carried, headerHeight });
                return slices;
            }
            const limit = start + available;
            const cut = blocks
                .map(b => b.bottom)
                .filter(y => y > start + 1 && y <= limit)
                .sort((a, b) => b - a)
                .find(isSafeCut) || limit;
            slices.push({ top: start, bottom: cut, carried, headerHeight });
            carried = tables.filter(t => t.body.top < cut - 0.5 && t.body.bottom > cut + 0.5);
            start = cut;
        }
    }

    // Captures `element` (a .pdf-page-wrapper) and lays it out over A4 pages
    // with a footer of `footerText` and "Page X of Y" on each.
    async function build(element, footerText) {
        // Fixed 1000px desktop layout for the capture, so the PDF looks the
        // same whatever the window size, and so the row positions measured
        // below match what html2canvas draws.
        element.classList.add('is-capturing');

        try {
            const canvas = await html2canvas(element, {
                scale: 2,
                useCORS: true,
                logging: false,
                scrollY: 0,
                scrollX: 0,
                windowWidth: 1050,
                backgroundColor: '#ffffff'
            });

            const pageWidthMm = 210;
            const pageHeightMm = 297;
            const marginMm = 12;
            const footerMm = 10;
            const contentWidthMm = pageWidthMm - marginMm * 2;
            const contentHeightMm = pageHeightMm - marginMm - footerMm - 4;
            const mmPerPx = contentWidthMm / element.offsetWidth;
            const k = canvas.width / element.offsetWidth;

            const slices = findPageSlices(element, contentHeightMm / mmPerPx);

            const JsPDF = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
            const pdf = new JsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });

            slices.forEach(({ top, bottom, carried, headerHeight }, index) => {
                const headerPx = Math.ceil(headerHeight * k);
                const bodyPx = Math.ceil((bottom - top) * k);
                const pageCanvas = document.createElement('canvas');
                pageCanvas.width = canvas.width;
                pageCanvas.height = headerPx + bodyPx;
                const ctx = pageCanvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
                carried.forEach(({ head }) => {
                    const x = Math.floor(head.left * k);
                    const w = Math.ceil(head.width * k);
                    const h = Math.ceil((head.bottom - head.top) * k);
                    ctx.drawImage(canvas, x, Math.floor(head.top * k), w, h, x, 0, w, h);
                });
                ctx.drawImage(canvas, 0, Math.floor(top * k), canvas.width, bodyPx,
                              0, headerPx, canvas.width, bodyPx);

                if (index > 0) pdf.addPage();
                pdf.addImage(pageCanvas.toDataURL('image/jpeg', 0.95), 'JPEG',
                             marginMm, marginMm, contentWidthMm, pageCanvas.height / k * mmPerPx);

                const footerY = pageHeightMm - footerMm + 2;
                pdf.setDrawColor(223, 232, 213);
                pdf.line(marginMm, footerY - 4, pageWidthMm - marginMm, footerY - 4);
                pdf.setFontSize(8);
                pdf.setTextColor(108, 117, 125);
                pdf.text(footerText, marginMm, footerY);
                pdf.text(`Page ${index + 1} of ${slices.length}`, pageWidthMm - marginMm, footerY, { align: 'right' });
            });

            return pdf;
        } finally {
            element.classList.remove('is-capturing');
        }
    }

    return { savePdf, build };
})();
