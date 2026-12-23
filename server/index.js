import app from './app.js';
const port = +process.env.PORT || 3000;
app.listen(port, () => console.log(`Ocean Oilfield on http://localhost:${port}  admin at /admin`));
