const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const { Readable } = require('stream');

// ─── MEMORY STORAGE — files go to Cloudinary, not disk ──
const storage = multer.memoryStorage();

// ─── FILE FILTER — Excel only ────────────────────────────
const excelFilter = (req, file, cb) => {
  const allowed = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel'
  ];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only Excel files (.xlsx, .xls) are allowed'), false);
  }
};

// ─── MULTER INSTANCES ────────────────────────────────────
const uploadSubmission = multer({
  storage,
  fileFilter: excelFilter,
  limits: { fileSize: 10 * 1024 * 1024 }
});

const uploadRequirement = multer({
  storage,
  fileFilter: excelFilter,
  limits: { fileSize: 10 * 1024 * 1024 }
});

// ─── UPLOAD TO CLOUDINARY HELPER ─────────────────────────
const uploadToCloudinary = (buffer, filename, folder) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'raw',       // required for Excel files
        folder: `iMocha/${folder}`,
        public_id: filename,
        use_filename: true,
        unique_filename: true
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );

    // Convert buffer to readable stream and pipe to Cloudinary
    const readable = new Readable();
    readable.push(buffer);
    readable.push(null);
    readable.pipe(stream);
  });
};

module.exports = { uploadSubmission, uploadRequirement, uploadToCloudinary };
