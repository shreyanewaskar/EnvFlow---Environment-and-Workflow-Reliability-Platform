import multer from 'multer'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter(request, file, callback) {
    const filename = file.originalname.split(/[\\/]/).pop() || ''
    if (!/^\.env(?:[._-][a-zA-Z0-9-]+)?$/.test(filename)) {
      const error = new Error('Upload must be a named .env configuration file.')
      error.statusCode = 400
      error.code = 'INVALID_UPLOAD'
      return callback(error)
    }
    return callback(null, true)
  },
})

export const configUpload = upload.single('file')