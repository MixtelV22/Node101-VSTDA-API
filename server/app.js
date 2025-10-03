const express = require('express');
const morgan = require('morgan');
const bodyParser = require('body-parser');
const fs = require('fs');
const app = express();

// Track server start time for uptime
const serverStartTime = Date.now();

// Middleware
app.use(morgan('dev'));
app.use(bodyParser.json());

// Error logging middleware
const logError = (error) => {
    const errorLog = `[${new Date().toISOString()}] ${error.stack || error}\n`;
    fs.appendFile('./error.log', errorLog, (err) => {
        if (err) console.error('Failed to write to error log:', err);
    });
};

// Mock data
let todoItems = [
    {
        todoItemId: 0,
        name: 'an item',
        priority: 3,
        completed: false
    },
    {
        todoItemId: 1,
        name: 'another item',
        priority: 2,
        completed: false
    },
    {
        todoItemId: 2,
        name: 'a done item',
        priority: 1,
        completed: true
    }
];

// Validation and sanitization helper
const sanitizeHtml = (str) => {
    if (typeof str !== 'string') return str;
    return str.replace(/[<>]/g, '');
};

const validateTodoItem = (item) => {
    const errors = [];
    
    if (typeof item.todoItemId !== 'number') {
        errors.push('todoItemId must be a number');
    }
    if (typeof item.name !== 'string' || item.name.trim() === '') {
        errors.push('name must be a non-empty string');
    }
    if (typeof item.priority !== 'number' || item.priority < 1 || item.priority > 5) {
        errors.push('priority must be a number between 1 and 5');
    }
    if (typeof item.completed !== 'boolean') {
        errors.push('completed must be a boolean');
    }
    
    return errors;
};

// Routes

// GET status with uptime
app.get('/', (req, res) => {
    const uptimeSeconds = Math.floor((Date.now() - serverStartTime) / 1000);
    res.status(200).json({ 
        status: 'ok',
        uptime: `${uptimeSeconds} seconds`
    });
});

// GET all todo items
app.get('/api/TodoItems', (req, res) => {
    res.status(200).json(todoItems);
});

// GET only completed items
app.get('/api/TodoItems/completed', (req, res) => {
    const completedItems = todoItems.filter(item => item.completed === true);
    res.status(200).json(completedItems);
});

// GET only incomplete items
app.get('/api/TodoItems/incomplete', (req, res) => {
    const incompleteItems = todoItems.filter(item => item.completed === false);
    res.status(200).json(incompleteItems);
});

// GET single todo item by ID
app.get('/api/TodoItems/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        
        const todoItem = todoItems.find(item => item.todoItemId === id);
        
        if (!todoItem) {
            return res.status(404).json({ error: 'Todo item not found' });
        }
        
        res.status(200).json(todoItem);
    } catch (error) {
        logError(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST new todo item with validation
app.post('/api/TodoItems', (req, res) => {
    try {
        const newItem = {
            todoItemId: req.body.todoItemId,
            name: sanitizeHtml(req.body.name),
            priority: req.body.priority,
            completed: req.body.completed
        };
        
        const validationErrors = validateTodoItem(newItem);
        
        if (validationErrors.length > 0) {
            return res.status(400).json({ 
                error: 'Validation failed',
                details: validationErrors 
            });
        }
        
        todoItems.push(newItem);
        res.status(201).json(newItem);
    } catch (error) {
        logError(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT - Replace entire todo item
app.put('/api/TodoItems/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        
        const index = todoItems.findIndex(item => item.todoItemId === id);
        
        if (index === -1) {
            return res.status(404).json({ error: 'Todo item not found' });
        }
        
        const updatedItem = {
            todoItemId: id,
            name: sanitizeHtml(req.body.name),
            priority: req.body.priority,
            completed: req.body.completed
        };
        
        const validationErrors = validateTodoItem(updatedItem);
        
        if (validationErrors.length > 0) {
            return res.status(400).json({ 
                error: 'Validation failed',
                details: validationErrors 
            });
        }
        
        todoItems[index] = updatedItem;
        res.status(200).json(updatedItem);
    } catch (error) {
        logError(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH - Partial update of todo item
app.patch('/api/TodoItems/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        
        const index = todoItems.findIndex(item => item.todoItemId === id);
        
        if (index === -1) {
            return res.status(404).json({ error: 'Todo item not found' });
        }
        
        const currentItem = todoItems[index];
        const updatedItem = {
            todoItemId: id,
            name: req.body.name !== undefined ? sanitizeHtml(req.body.name) : currentItem.name,
            priority: req.body.priority !== undefined ? req.body.priority : currentItem.priority,
            completed: req.body.completed !== undefined ? req.body.completed : currentItem.completed
        };
        
        const validationErrors = validateTodoItem(updatedItem);
        
        if (validationErrors.length > 0) {
            return res.status(400).json({ 
                error: 'Validation failed',
                details: validationErrors 
            });
        }
        
        todoItems[index] = updatedItem;
        res.status(200).json(updatedItem);
    } catch (error) {
        logError(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE todo item by ID
app.delete('/api/TodoItems/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        
        const index = todoItems.findIndex(item => item.todoItemId === id);
        
        if (index === -1) {
            return res.status(404).json({ error: 'Todo item not found' });
        }
        
        const deletedItem = todoItems.splice(index, 1)[0];
        res.status(200).json(deletedItem);
    } catch (error) {
        logError(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = app;
