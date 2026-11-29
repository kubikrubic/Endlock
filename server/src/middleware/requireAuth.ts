import type {
    Request,
    Response,
    NextFunction
} from 'express'

import jwt from 'jsonwebtoken'
import { JWT_SECRET } from '../config'

export function requireAuth(
    req: Request,
    res: Response,
    next: NextFunction
): void {
    const authorization = req.headers.authorization

    if (!authorization?.startsWith('Bearer ')) {
        res.status(401).json({
            message: 'Необходима авторизация'
        })
        return
    }

    const token = authorization.slice(7)

    try {
        const payload = jwt.verify(token, JWT_SECRET, {
            algorithms: ['HS256']
        })

        if (
            typeof payload === 'string' ||
            typeof payload.userId !== 'number' ||
            !Number.isSafeInteger(payload.userId) ||
            payload.userId <= 0
        ) {
            res.status(401).json({
                message: 'Некорректный токен'
            })
            return
        }

        res.locals.userId = payload.userId
    } catch {
        res.status(401).json({
            message: 'Недействительный или просроченный токен'
        })
        return
    }

    next()
}