const app = require('./app')

const PORT = process.env.PORT || 22000

app.listen(PORT, () => {
    console.log(`Сервер запущен на ${PORT}`)
})