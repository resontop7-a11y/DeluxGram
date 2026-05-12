const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const db = new Database('chatapp.db');

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        avatar TEXT DEFAULT '👤',
        status TEXT DEFAULT 'онлайн',
        phone TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS chats (
        id TEXT PRIMARY KEY,
        user1_id TEXT NOT NULL,
        user2_id TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        chat_id TEXT NOT NULL,
        from_user TEXT NOT NULL,
        text TEXT,
        type TEXT DEFAULT 'text',
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );
`);

console.log('✅ База данных готова');

// Вход
app.post('/api/login', (req, res) => {
    const { id, name, avatar } = req.body;
    let user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    
    if (!user) {
        db.prepare('INSERT INTO users (id, name, avatar) VALUES (?, ?, ?)').run(id, name, avatar || '👤');
        user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    } else {
        db.prepare('UPDATE users SET status = ? WHERE id = ?').run('онлайн', id);
        user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    }
    
    console.log(`👤 ${name} вошёл`);
    res.json({ success: true, user });
});

// Создать чат
app.post('/api/chats', (req, res) => {
    const { user1, user2 } = req.body;
    const chatId = [user1, user2].sort().join('_');
    
    let chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(chatId);
    
    if (!chat) {
        db.prepare('INSERT INTO chats (id, user1_id, user2_id) VALUES (?, ?, ?)').run(chatId, user1, user2);
        chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(chatId);
    }
    
    const messages = db.prepare('SELECT * FROM messages WHERE chat_id = ? ORDER BY timestamp').all(chatId);
    res.json({ success: true, chat, messages });
});

// Отправить сообщение
app.post('/api/messages', (req, res) => {
    const { chatId, fromUser, text, type } = req.body;
    const result = db.prepare('INSERT INTO messages (chat_id, from_user, text, type) VALUES (?, ?, ?, ?)').run(
        chatId, fromUser, text, type || 'text'
    );
    const message = db.prepare('SELECT * FROM messages WHERE id = ?').get(result.lastInsertRowid);
    console.log(`📩 ${fromUser}: ${text.substring(0, 30)}`);
    res.json({ success: true, message });
});

// Получить сообщения
app.get('/api/messages/:chatId', (req, res) => {
    const messages = db.prepare('SELECT * FROM messages WHERE chat_id = ? ORDER BY timestamp').all(req.params.chatId);
    res.json({ success: true, messages });
});

// Получить чаты пользователя
app.get('/api/chats/:userId', (req, res) => {
    const chats = db.prepare(`
        SELECT *, CASE WHEN user1_id = ? THEN user2_id ELSE user1_id END as partner_id
        FROM chats WHERE user1_id = ? OR user2_id = ?
    `).all(req.params.userId, req.params.userId, req.params.userId);
    
    const result = chats.map(chat => {
        const partner = db.prepare('SELECT id, name, avatar, status FROM users WHERE id = ?').get(chat.partner_id);
        const lastMessage = db.prepare('SELECT * FROM messages WHERE chat_id = ? ORDER BY timestamp DESC LIMIT 1').get(chat.id);
        return { id: chat.id, partner: partner || { id: chat.partner_id, name: 'Неизвестный', avatar: '❓' }, lastMessage, unread: 0 };
    });
    
    res.json({ success: true, chats: result });
});

// Все пользователи
app.get('/api/users', (req, res) => {
    const users = db.prepare('SELECT id, name, avatar, status FROM users').all();
    res.json({ success: true, users });
});

// Обновить профиль
app.put('/api/users/:userId', (req, res) => {
    const { name, status, avatar } = req.body;
    if (name) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, req.params.userId);
    if (status) db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, req.params.userId);
    if (avatar) db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(avatar, req.params.userId);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.userId);
    res.json({ success: true, user });
});

app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на порту ${PORT}`);
});
