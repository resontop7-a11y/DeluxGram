const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

let users = [];
let chats = [];
let messages = [];

app.get('/', (req, res) => {
    res.json({ status: 'ok' });
});

app.post('/api/login', (req, res) => {
    const { id, name, avatar } = req.body;
    let user = users.find(u => u.id === id);
    if (!user) {
        user = { id, name, avatar: avatar || '👤', status: 'онлайн' };
        users.push(user);
    }
    res.json({ success: true, user });
});

app.post('/api/chats', (req, res) => {
    const { user1, user2 } = req.body;
    const chatId = [user1, user2].sort().join('_');
    let chat = chats.find(c => c.id === chatId);
    if (!chat) {
        chat = { id: chatId, user1_id: user1, user2_id: user2 };
        chats.push(chat);
    }
    res.json({ success: true, chat });
});

app.post('/api/messages', (req, res) => {
    const { chatId, fromUser, text, type } = req.body;
    const msg = { chat_id: chatId, from_user: fromUser, text, type: type || 'text', timestamp: new Date().toISOString() };
    messages.push(msg);
    res.json({ success: true, message: msg });
});

app.get('/api/messages/:chatId', (req, res) => {
    const msgs = messages.filter(m => m.chat_id === req.params.chatId);
    res.json({ success: true, messages: msgs });
});

app.get('/api/chats/:userId', (req, res) => {
    const userChats = chats.filter(c => c.user1_id === req.params.userId || c.user2_id === req.params.userId);
    const result = userChats.map(c => {
        const partnerId = c.user1_id === req.params.userId ? c.user2_id : c.user1_id;
        const partner = users.find(u => u.id === partnerId);
        const chatMsgs = messages.filter(m => m.chat_id === c.id);
        const last = chatMsgs.length > 0 ? chatMsgs[chatMsgs.length - 1] : null;
        return { id: c.id, partner: partner || { id: partnerId, name: '?', avatar: '❓' }, lastMessage: last, unread: 0 };
    });
    res.json({ success: true, chats: result });
});

app.get('/api/users', (req, res) => {
    res.json({ success: true, users });
});

app.put('/api/users/:userId', (req, res) => {
    const user = users.find(u => u.id === req.params.userId);
    if (user) {
        if (req.body.name) user.name = req.body.name;
        if (req.body.status) user.status = req.body.status;
    }
    res.json({ success: true, user });
});

app.listen(PORT, () => console.log('OK ' + PORT));
