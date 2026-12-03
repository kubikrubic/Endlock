import express from 'express'
import cors from 'cors'
import { db } from './database'
import { authRouter } from './routes/auth'
import { leaderboardRouter } from './routes/leaderboard'

const app = express();
const PORT = 3000;

app.use(cors())
app.use(express.json({limit: '16kb' }))
app.use('/api/auth', authRouter)
app.use('/api/leaderboard', leaderboardRouter)

app.get('/api/health', (req, res) => {
    db.prepare('SELECT 1').get()

    res.json({
        status: 'ok',
        message: 'Endlock server is running',
        database: 'connected'
    })
})

const server = app.listen(PORT, '127.0.0.1')

server.once('listening', () => {
    console.log(`Server started: http://127.0.0.1:${PORT}`)

    process.parentPort?.postMessage({
      type: 'ready'
    })
})

server.once('error', (error) => {
    console.error('Server startup error:', error)

    process.parentPort?.postMessage({
        type: 'error',
        message: error.message
    })

    process.exit(1)
})