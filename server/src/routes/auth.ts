import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { db } from '../database'
import { JWT_SECRET } from '../config'

export const authRouter = Router()

interface UserRow {
  id: number
  username: string
  password_hash: string
}

function createToken(userId: number): string {
  return jwt.sign(
    { userId },
    JWT_SECRET,
    { expiresIn: '24h', algorithm: 'HS256' }
  )
}

authRouter.post('/register', async (req, res) => {
    const { username, password } = req.body ?? {}

    if (
        typeof username !== 'string' ||
        typeof password !== 'string'
    ) {
        res.status(400).json({
            message: 'Некорректные данные'
        })
        return
    }

    const name = username.trim()

    if (name.length < 3 || name.length > 24) {
        res.status(400).json({
            message: 'Имя должно содержать от 3 до 24 символов'
        })
        return
    }

    if (
        password.length < 8 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        res.status(400).json({
            message: 'Пароль должен содержать от 8 символов до 72 байт'
        })
        return
    }

    const passwordHash = await bcrypt.hash(password, 12)

    const result = db.prepare(`
        INSERT INTO users (username, password_hash)
        VALUES (?, ?)
        ON CONFLICT(username) DO NOTHING
    `).run(name, passwordHash)

    if (result.changes === 0) {
        res.status(409).json({
            message: 'Такое имя пользователя уже занято'
        })
        return
    }

    const user = {
        id: Number(result.lastInsertRowid),
        username: name
    }

    res.status(201).json({
        user,
        token: createToken(user.id)
    })
})

authRouter.post('/login', async (req, res) => {
    const { username, password } = req.body ?? {}

    if (
        typeof username !== 'string' ||
        typeof password !== 'string' ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        res.status(400).json({
            message: 'Некорректные данные'
        })
        return
    }

    const user = db.prepare(`
        SELECT id, username, password_hash
        FROM users
        WHERE username = ?
    `).get(username.trim()) as UserRow | undefined

    if (
        !user ||
        !(await bcrypt.compare(password, user.password_hash))
    ) {
        res.status(401).json({
            message: 'Неверное имя пользователя или пароль'
        })
        return
    }

    res.json({
        user: {
            id: user.id,
            username: user.username
        },
        token: createToken(user.id)
    })
})