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

app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server started: http://127.0.0.1:${PORT}`)
})