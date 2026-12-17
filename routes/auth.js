const express = require("express")
const db = require("../db")
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { SECRET } = require("../middleware/auth")

const router = express.Router()

function issueToken(user) {
    return jwt.sign(user, SECRET,   {expiresIn: "1h"})
}

router.post("/signup", (req,res) => {
    const username = String(req.body?.username ?? '').trim()
    const email = String(req.body?.email ?? '').trim() || null
    const password = String(req.body?.password ?? '').trim()

    if(!username) {
        return res.status(400).json({error: "username обязателен"})
    }
    if (username.length <= 3) {
        return res.status(400).json({error: "username должен быть больше 3 символов"})
    }
    if (!password) {
        return res.status(400).json({error: "Пароль обязателен"})
    }
    if (password.length <= 6) {
        return res.status(400).json({error: "Пароль должен быть больше 6 символов"})
    }
    const existingUsername = db.prepare("SELECT id FROM users WHERE username = ?").get(username)
    if (existingUsername) {
        return res.status(409).json({error: "Пользователь с таким username уже существует"})
    }
    if (email) {
        const existingEmail = db.prepare("SELECT id FROM users WHERE email = ?").get(email)
        if (existingEmail) {
            return res.status(409).json({error: "Пользователь с таким email уже существует"})
        }
    }
    const hash = bcrypt.hashSync(password, bcrypt.genSaltSync(10))
    const result = db
        .prepare("INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)")
        .run(username, email, hash, "admin")

    const user = db
        .prepare('SELECT username, email, role, created_at FROM users WHERE id = ?')
        .get(result.lastInsertRowid)

    const token = issueToken(user)

    res.status(201).json({token, user: user})
})

router.post('/login', (req, res) => {
    const login = String(req.body?.username ?? req.body?.email ?? '').trim()
    const password = String(req.body?.password ?? '')

    if (!login || !password) {
        return res
            .status(400)
            .json({ error: 'username и password обязательны' })
    }

    const user = db
        .prepare('SELECT * FROM users WHERE username = ? OR email = ?')
        .get(login, login)

    if (!user) {
        return res.status(401).json({ error: 'Неверный username или password' })
    }

    const valid = bcrypt.compareSync(password, user.password)
    if (!valid) {
        return res.status(401).json({ error: 'Неверный username или password' })
    }

    const token = issueToken(user)
    res.json({ token, user: publicUser(user) })
})

function publicUser(user) {
    const { password, ...safeUser } = user
    return safeUser
}

module.exports = router
