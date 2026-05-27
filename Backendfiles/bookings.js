const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const villas = require('../data/villas.json');


const bookings = [];

router.get('/', (req, res) => {
  let results = [...bookings];
  const { villaId, status, guestEmail } = req.query;

  if (villaId) results = results.filter(b => b.villaId === villaId);
  if (status) results = results.filter(b => b.status === status);
  if (guestEmail) results = results.filter(b => b.guestEmail.toLowerCase() === guestEmail.toLowerCase());

  results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ count: results.length, data: results });
});

// GET /api/bookings/stats
router.get('/stats', (req, res) => {
  const total = bookings.length;
  const confirmed = bookings.filter(b => b.status === 'confirmed').length;
  const pending = bookings.filter(b => b.status === 'pending').length;
  const revenue = bookings
    .filter(b => b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.totalPrice, 0);

  res.json({
    data: { total, confirmed, pending, revenue }
  });
});

// GET /api/bookings/:id
router.get('/:id', (req, res) => {
  const booking = bookings.find(b => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  res.json({ data: booking });
});

// POST /api/bookings — create new booking
router.post('/', (req, res) => {
  const { villaId, guestName, guestEmail, guestPhone, checkIn, checkOut, guests, notes } = req.body;

  if (!villaId || !guestName || !guestEmail || !checkIn || !checkOut || !guests) {
    return res.status(400).json({ error: 'Missing required fields: villaId, guestName, guestEmail, checkIn, checkOut, guests' });
  }

  const villa = villas.find(v => v.id === villaId);
  if (!villa) return res.status(404).json({ error: 'Villa not found' });
  if (!villa.available) return res.status(409).json({ error: 'Villa is not available' });

  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  if (checkOutDate <= checkInDate) {
    return res.status(400).json({ error: 'Check-out must be after check-in' });
  }

  const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
  const totalPrice = nights * villa.price;

  const booking = {
    id: `booking-${uuidv4().slice(0, 6)}`,
    villaId,
    villaName: villa.name,
    guestName,
    guestEmail,
    guestPhone: guestPhone || '',
    checkIn,
    checkOut,
    nights,
    guests: Number(guests),
    totalPrice,
    status: 'pending',
    notes: notes || '',
    createdAt: new Date().toISOString()
  };

  bookings.push(booking);
  res.status(201).json({ data: booking, message: 'Booking created successfully' });
});

// PATCH /api/bookings/:id/status — admin: update status
router.patch('/:id/status', (req, res) => {
  const { status } = req.body;
  const validStatuses = ['pending', 'confirmed', 'cancelled', 'checked-in', 'checked-out'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: `Invalid status. Valid: ${validStatuses.join(', ')}` });
  }

  const idx = bookings.findIndex(b => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Booking not found' });

  bookings[idx].status = status;
  res.json({ data: bookings[idx], message: 'Status updated' });
});

// DELETE /api/bookings/:id — admin: cancel
router.delete('/:id', (req, res) => {
  const idx = bookings.findIndex(b => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Booking not found' });
  bookings[idx].status = 'cancelled';
  res.json({ data: bookings[idx], message: 'Booking cancelled' });
});

module.exports = router;
