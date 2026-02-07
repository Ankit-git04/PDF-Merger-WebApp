const fs = require('fs').promises;
const { PDFDocument } = require('pdf-lib');

async function mergePdfs(inputPaths) {
    if (!inputPaths || inputPaths.length < 2) {
        throw new Error('At least 2 PDF files are required');
    }

    const mergedPdf = await PDFDocument.create();

    for (const filePath of inputPaths) {
        const pdfBytes = await fs.readFile(filePath);
        const pdf = await PDFDocument.load(pdfBytes);

        const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        pages.forEach(page => mergedPdf.addPage(page));
    }

    const mergedBytes = await mergedPdf.save();
    return mergedBytes;
}

module.exports = mergePdfs;
