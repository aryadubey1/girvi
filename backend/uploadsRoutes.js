const express = require('express');
const path = require('path');
const router = express.Router();

// Serves an uploaded photo only if a customer or loan photo in the logged-in
// account's database (req.db) points at it. Photo paths are stored as written by
// multer, e.g. 'uploads/loans/123-x.jpg' (or with backslashes when saved on Windows).
router.get('/*filePath', async (req, res) => {
  try {
    const relPath = ['uploads', ...req.params.filePath].join('/');

    const result = await req.db.query(
      `SELECT 1 FROM customers WHERE translate(photo_path, chr(92), '/') = $1
       UNION ALL
       SELECT 1 FROM loan_photos WHERE translate(photo_path, chr(92), '/') = $1
       LIMIT 1`,
      [relPath]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Photo not found' });
    }

    // `root` makes sendFile refuse any path that escapes the uploads folder.
    res.set('Cache-Control', 'private, max-age=3600');
    res.sendFile(relPath, { root: path.resolve('.'), dotfiles: 'deny' }, (err) => {
      if (err && !res.headersSent) res.status(404).json({ error: 'Photo not found' });
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load photo' });
  }
});

module.exports = router;
