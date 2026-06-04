import express from 'express';
import chatHandler from './chat.js';

const app = express();
app.use(express.json());
app.post('/api/chat', chatHandler);

const PORT = 3002;
app.listen(PORT, () => {
  console.log(`API dev server running on http://localhost:${PORT}`);
});
