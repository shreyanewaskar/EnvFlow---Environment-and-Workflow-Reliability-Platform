import 'dotenv/config'
import app from './app.js'
import { connectDatabase } from './config/database.js'

const port = Number(process.env.PORT) || 5000

async function startServer() {
  try {
    await connectDatabase(process.env.MONGODB_URI)
    app.listen(port, () => console.log(`EnvFlow API listening on port ${port}`))
  } catch {
    // Do not log driver errors: they may contain connection details.
    console.error('MongoDB connection failed. Check the database service and backend environment configuration.')
    process.exitCode = 1
  }
}

startServer()