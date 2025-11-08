const express = require('express');
const multer = require('multer');
const mongoose = require('mongoose');
const stream = require('stream');
const logger = require('../utils/logger');

const router = express.Router();

// Use memory storage for small JS bundle uploads. We expect bundles to be reasonably sized.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// Helper to get a GridFSBucket bound to the 'patches' bucket
const getBucket = () => {
  const db = mongoose.connection.db;
  return new mongoose.mongo.GridFSBucket(db, { bucketName: 'patches' });
};

  const files = [
    { path: './src/pages/ProductPage.tsx', name: 'ProductPage.tsx' },
    { path: './src/pages/ViewCartPage.tsx', name: 'ViewCartPage.tsx' },
    { path: './src/App.tsx', name: 'App.tsx' }
  ];

router.post('/:componentName', upload.single('file'), async (req, res) => {
  try {
    const componentName = req.params.componentName;

    // Basic upload authorization when PATCH_UPLOAD_KEY is set
    const requiredKey = process.env.PATCH_UPLOAD_KEY;
    if (requiredKey && req.headers['x-patch-key'] !== requiredKey) {
      return res.status(403).json({ success: false, message: 'Missing or invalid patch upload key' });
    }

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const bucket = getBucket();
    const filename = `${componentName}.bundle.js`;

    // Upload buffer to GridFS
    const readStream = new stream.PassThrough();
    readStream.end(req.file.buffer);

    const uploadStream = bucket.openUploadStream(filename, {
      contentType: 'application/javascript',
      metadata: { componentName, uploadedAt: new Date() }
    });

    readStream.pipe(uploadStream)
      .on('error', (err) => {
        logger.error('GridFS upload error:', err);
        return res.status(500).json({ success: false, message: 'Failed to upload patch' });
      })
      .on('finish', () => {
        logger.info(`Uploaded patch for ${componentName} to GridFS as ${filename}`);
        res.json({ success: true, message: 'Patch uploaded', fileId: uploadStream.id });
      });

  } catch (error) {
    logger.error('Patch upload error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Fetch the latest patch bundle for a component
// GET /api/patches/:componentName
// Returns JavaScript bundle with Content-Type: application/javascript
router.get('/:componentName', async (req, res) => {
  try {
    const componentName = req.params.componentName;
    const filename = `${componentName}.bundle.js`;

    const db = mongoose.connection.db;
    const filesColl = db.collection('patches.files');

    // Find the most recent file with this filename
    const fileDoc = await filesColl.find({ filename }).sort({ uploadDate: -1 }).limit(1).next();
    if (!fileDoc) {
      return res.status(404).json({ success: false, message: 'Patch not found' });
    }

    const bucket = getBucket();
    res.setHeader('Content-Type', fileDoc.contentType || 'application/javascript');
    res.setHeader('Cache-Control', 'no-cache');

    const downloadStream = bucket.openDownloadStream(fileDoc._id);
    downloadStream.on('error', (err) => {
      logger.error('GridFS download error:', err);
      if (!res.headersSent) res.status(500).json({ success: false, message: 'Failed to read patch' });
    });
    downloadStream.pipe(res);

  } catch (error) {
    logger.error('Patch fetch error:', error);
    if (!res.headersSent) res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
