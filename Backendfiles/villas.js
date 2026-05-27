const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const villas  = require('../data/villas.json');

// GET /api/villas — list with optional filters
router.get('/', (req, res) => {
  let results = [...villas];
  const { city, type, minPrice, maxPrice, bedrooms, guests, available, search, sort } = req.query;

  if (city) results = results.filter(v => v.city.toLowerCase() === city.toLowerCase());
  if (type) results = results.filter(v => v.type.toLowerCase() === type.toLowerCase());
  if (minPrice) results = results.filter(v => v.price >= Number(minPrice));
  if (maxPrice) results = results.filter(v => v.price <= Number(maxPrice));
  if (bedrooms) results = results.filter(v => v.bedrooms >= Number(bedrooms));
  if (guests) results = results.filter(v => v.guests >= Number(guests));
  if (available !== undefined) results = results.filter(v => v.available === (available === 'true'));
  if (search) {
    const q = search.toLowerCase();
    results = results.filter(v =>
      v.name.toLowerCase().includes(q) ||
      v.location.toLowerCase().includes(q) ||
      v.description.toLowerCase().includes(q)
    );
  }

  if (sort === 'price-asc') results.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') results.sort((a, b) => b.price - a.price);
  else if (sort === 'rating') results.sort((a, b) => b.rating - a.rating);
  else if (sort === 'newest') results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({ count: results.length, data: results });
});

// GET /api/villas/featured
router.get('/featured', (req, res) => {
  const featured = villas.filter(v => v.featured && v.available);
  res.json({ data: featured });
});

// GET /api/villas/:id
router.get('/:id', (req, res) => {
  const villa = villas.find(v => v.id === req.params.id);
  if (!villa) return res.status(404).json({ error: 'Villa not found' });
  res.json({ data: villa });
});

// POST /api/villas — admin: create
router.post('/', (req, res) => {
  const required = ['name', 'location', 'city', 'price', 'bedrooms', 'bathrooms', 'guests', 'type'];
  for (const field of required) {
    if (!req.body[field]) return res.status(400).json({ error: `Field "${field}" is required` });
  }
  const villa = {
    id: `villa-${uuidv4().slice(0, 6)}`,
    ...req.body,
    rating: 0,
    reviews: 0,
    available: req.body.available !== false,
    featured: req.body.featured || false,
    images: req.body.images || [],
    thumbnail: req.body.thumbnail || req.body.images?.[0] || '',
    image: req.body.thumbnail || req.body.images?.[0] || '',
    amenities: req.body.amenities || [],
    createdAt: new Date().toISOString()
  };
  villas.push(villa);
  res.status(201).json({ data: villa });
});

// PUT /api/villas/:id — admin: update
router.put('/:id', (req, res) => {
  const idx = villas.findIndex(v => v.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Villa not found' });
  villas[idx] = { ...villas[idx], ...req.body, id: villas[idx].id };
  res.json({ data: villas[idx] });
});

// DELETE /api/villas/:id — admin: delete
router.delete('/:id', (req, res) => {
  const idx = villas.findIndex(v => v.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Villa not found' });
  const deleted = villas.splice(idx, 1)[0];
  res.json({ message: 'Deleted', data: deleted });
});

module.exports = router;
