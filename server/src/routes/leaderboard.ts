import { Router } from 'express'
import { db } from '../database'
import { requireAuth } from '../middleware/requireAuth'

export const leaderboardRouter = Router()

leaderboardRouter.get('/', (_req, res) => {
    const rows = db.prepare(`
        SELECT
            runs.id,
            users.username,
            runs.location AS locationId,
            runs.score,
            runs.hero_level AS heroLevel,
            runs.kills,
            runs.duration,
            runs.victory,
            runs.created_at AS createdAt
        FROM runs
        INNER JOIN users ON runs.user_id = users.id
        ORDER BY runs.score DESC, runs.id ASC
        LIMIT 100
    `).all()

    res.json(rows.map(row => ({
        ...row,
        victory: row.victory === 1
    })))
})

leaderboardRouter.post('/', requireAuth, (req, res) => {
    const {
        locationId,
        score,
        heroLevel,
        kills,
        duration,
        victory
    } = req.body ?? {}

    if (
        (locationId !== 'forest' &&
            locationId !== 'dungeon') ||
        !Number.isSafeInteger(score) ||
        score < 0 ||
        !Number.isSafeInteger(heroLevel) ||
        heroLevel < 1 ||
        !Number.isSafeInteger(kills) ||
        kills < 0 ||
        typeof duration !== 'number' ||
        !Number.isFinite(duration) ||
        duration < 0 ||
        typeof victory !== 'boolean'
    ) {
        res.status(400).json({
            message: 'Некорректные результаты игры'
        })
        return
    }

    const userId = res.locals.userId

    const result = db.prepare(`
        INSERT INTO runs (
            user_id,
            location,
            score,
            hero_level,
            kills,
            duration,
            victory
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
        userId,
        locationId,
        score,
        heroLevel,
        kills,
        duration,
        victory ? 1 : 0
    )

    res.status(201).json({
        id: Number(result.lastInsertRowid),
        message: 'Результат успешно сохранён'
    })
})