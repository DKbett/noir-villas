const express = require('express');
const cors = require('cors');
const path = require('path');

const villasRouter = require('./villas');
const bookingsRouter = require('./bookings');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname,'..', 'public')));

// API Routes
app.use('/api/villas', villasRouter);
app.use('/api/bookings', bookingsRouter);

// Serve frontend pages
app.get('/', (req, res) => res.sendFile(path.join(__dirname,'..', 'public', 'index.html')));
app.get('/listings', (req, res) => res.sendFile(path.join(__dirname,'..', 'public', 'listings.html')));
app.get('/villa/:id', (req, res) => res.sendFile(path.join(__dirname,'..', 'public', 'villa-detail.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname,'..', 'public', 'admin.html')));

app.listen(PORT, () => {
  console.log(`\n  NOIR VILLAS — Server running`);
  console.log(`  → http://localhost:${PORT}\n`);
});

module.exports = app;
