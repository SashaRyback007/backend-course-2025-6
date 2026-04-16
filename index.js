const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { program } = require('commander');

program
  .requiredOption('-h, --host <type>', 'host')
  .requiredOption('-p, --port <number>', 'port')
  .requiredOption('-c, --cache <path>', 'cache dir');

program.parse(process.argv);
const options = program.opts();

const app = express();

// Налаштування Multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, options.cache),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

let inventory = [];

// --- API ---

// 1. POST /register
app.post('/register', upload.single('photo'), (req, res) => {
    const { inventory_name, description } = req.body;
    if (!inventory_name) return res.status(400).send('Bad Request: inventory_name is required');

    const newItem = {
        id: Math.random().toString(36).substr(2, 9),
        inventory_name,
        description: description || '',
        photo: req.file ? req.file.filename : null
    };
    inventory.push(newItem);
    res.status(201).json(newItem);
});

// 2. GET /inventory
app.get('/inventory', (req, res) => {
    const list = inventory.map(item => ({
        ...item,
        photo_url: item.photo ? `http://${options.host}:${options.port}/inventory/${item.id}/photo` : null
    }));
    res.status(200).json(list);
});

// 3. GET /inventory/:id
app.get('/inventory/:id', (req, res) => {
    const item = inventory.find(i => i.id === req.params.id);
    if (!item) return res.status(404).send('Not Found');
    res.status(200).json({
        ...item,
        photo_url: item.photo ? `http://${options.host}:${options.port}/inventory/${item.id}/photo` : null
    });
});

// 4. PUT /inventory/:id
app.put('/inventory/:id', (req, res) => {
    const item = inventory.find(i => i.id === req.params.id);
    if (!item) return res.status(404).send('Not Found');
    
    if (req.body.inventory_name) item.inventory_name = req.body.inventory_name;
    if (req.body.description) item.description = req.body.description;
    
    res.status(200).json(item);
});

// 5. GET /inventory/:id/photo
app.get('/inventory/:id/photo', (req, res) => {
    const item = inventory.find(i => i.id === req.params.id);
    if (!item || !item.photo) return res.status(404).send('Not Found');
    res.status(200).header('Content-Type', 'image/jpeg').sendFile(path.resolve(options.cache, item.photo));
});

// 6. DELETE /inventory/:id
app.delete('/inventory/:id', (req, res) => {
    const index = inventory.findIndex(i => i.id === req.params.id);
    if (index === -1) return res.status(404).send('Not Found');
    inventory.splice(index, 1);
    res.status(200).send('Deleted');
});

// 7. POST /search (відповідає логіці форми)
app.post('/search', (req, res) => {
    const { id, has_photo } = req.body; // використовуємо has_photo
    const item = inventory.find(i => i.id === id);
    if (!item) return res.status(404).send('Not Found');

    let result = { ...item };
    if (has_photo === 'on') {
        result.photo_url = `http://${options.host}:${options.port}/inventory/${item.id}/photo`;
    }
    res.status(200).json(result);
});

// Ендпоінти для форм
app.get('/RegisterForm.html', (req, res) => res.sendFile(path.resolve('RegisterForm.html')));
app.get('/SearchForm.html', (req, res) => res.sendFile(path.resolve('SearchForm.html')));

app.all('*', (req, res) => res.status(405).send('Method Not Allowed'));

app.listen(options.port, options.host, () => {
    console.log(`Server started on http://${options.host}:${options.port}`);
});