const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const mergePdfs = require('./merge');

const app = express();
const port = 3000;

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

// Accept only PDFs
const upload = multer({
    dest: uploadDir,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') cb(null, true);
        else cb(null, false);
    }
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.post('/uploads', upload.array('pdfs', 12), async (req, res) => {
    const uploadedPaths = (req.files || []).map(f => f.path);

    if (!req.files || req.files.length < 2) {
        // cleanup any uploaded files if any
        for (const p of uploadedPaths) {
            try { await fs.promises.unlink(p); } catch (_) {}
        }
        return res.status(400).json({ error: 'Select at least 2 PDFs' });
    }

    try {
        const mergedBytes = await mergePdfs(uploadedPaths);

        const outName = `merged_${Date.now()}.pdf`;
        const outPath = path.join(uploadDir, outName);
        await fs.promises.writeFile(outPath, mergedBytes);

        // remove uploaded source files
        for (const p of uploadedPaths) {
            try { await fs.promises.unlink(p); } catch (e) { console.error('cleanup failed', e); }
        }

        // return URL for client to download when they choose
        const downloadUrl = `/download/${encodeURIComponent(outName)}`;
        return res.json({ downloadUrl });
    } catch (err) {
        console.error(err);
        // cleanup uploaded files on error
        for (const p of uploadedPaths) {
            try { await fs.promises.unlink(p); } catch (_) {}
        }
        return res.status(500).json({ error: 'PDF merge failed' });
    }
});

// Serve merged files for download
app.get('/download/:name', (req, res) => {
    const name = req.params.name;
    const filePath = path.join(uploadDir, name);
    if (!fs.existsSync(filePath)) return res.status(404).send('File not found');
    res.download(filePath, 'merged.pdf', (err) => {
        if (err) console.error('Download error:', err);
        // optionally: keep files or add TTL cleanup separately
    });
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
