// Local dev server — wraps the Express app on port 3001
// Run: node server.js
require('dotenv').config();
const app = require('./api/index');
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
