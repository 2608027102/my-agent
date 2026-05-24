import { createApp } from './server';

const PORT = process.env.PORT || 3001;
const app = createApp();

app.listen(PORT, () => {
  console.log(`[agent] Server running at http://localhost:${PORT}`);
});
