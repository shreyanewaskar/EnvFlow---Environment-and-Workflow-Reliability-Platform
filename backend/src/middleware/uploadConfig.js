import multer from 'multer'

export function isEnvConfigurationFilename(originalName) {
  const filename = String(originalName || '').split(/[\\/]/).pop() || ''
  return /^(?:\.env(?:[._-][a-zA-Z0-9-]+)?|[a-zA-Z0-9][a-zA-Z0-9._ -]*\.env)$/i.test(filename)
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter(request, file, callback) {
    if (!isEnvConfigurationFilename(file.originalname)) {
      const error = new Error('Choose a .env file, such as .env.production or Production.env.')
      error.statusCode = 400
      error.code = 'INVALID_UPLOAD'
      return callback(error)
    }
    return callback(null, true)
  },
})

export const configUpload = upload.single('file')