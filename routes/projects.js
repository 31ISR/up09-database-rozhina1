const express = require("express")
const db = require("../db")
const { auth } = require("../middleware/auth")

const router = express.Router()

router.use(auth)

function isAdmin(user) {
    return user?.role == "admin"
}

router.get("/", (req, res) => {
    const projects = isAdmin(req.user) 
    ? db.prepare("SELECT * FROM projects ORDER BY id").all() 
    : db
        .prepare("SELECT * FROM projects WHERE user_id - ? ORDER BY id") 
        .all(req.user.id)
    res.json(projects)
})



router.post("/", (req, res) => {
    const title = String(req.body?.title ?? "").trim()
    if (!title) {
        return res.status(400).json({ error: "title обязателен" })
    }

    const result = db
        .prepare("INSERT INTO projects (title, user_id) values (?, ?)")
        .run(title, req.user.id)

    const project = db
        .prepare("SELECT * FROM projects WHERE id = ?")
        .get(result.lastInsertRowid)

    res.status(201).json(project)
})

router.get("/:id", (req, res) => {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
        return res
            .status(400)
            .json({ error: "id должно быть целым положительным числом" })
    }

    const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(id)

    if (!project) return res.status(404).json({ error: "Проект не найден" })

    res.json(project)
})

router.delete("/:id", (req, res) => {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: "id должен быть положительным" })
    }

    const results = db.prepare("DELETE FROM projects WHERE id = ?").run(id)

    if (results.changes === 0) {
        return res.status(404).json({ error: "Проект не найден" })
    }

    res.status(204).end()
})

module.exports = router
