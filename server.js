const express = require('express');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'super-secret-key-for-blog-platform'; // For demonstration purposes

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Middleware to verify JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// --- AUTHENTICATION ROUTES ---

// Register
app.post('/api/auth/register', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    db.run('INSERT INTO users (username, password) VALUES (?, ?)', [username, hashedPassword], function(err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(400).json({ error: 'Username already exists' });
        }
        return res.status(500).json({ error: 'Internal server error' });
      }
      res.status(201).json({ message: 'User registered successfully' });
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

  db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
    if (err) return res.status(500).json({ error: 'Internal server error' });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    try {
      if (await bcrypt.compare(password, user.password)) {
        const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token, username: user.username, userId: user.id });
      } else {
        res.status(400).json({ error: 'Invalid credentials' });
      }
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  });
});

// --- POSTS ROUTES ---

// Get all posts
app.get('/api/posts', (req, res) => {
  const query = `
    SELECT posts.*, users.username as author 
    FROM posts 
    JOIN users ON posts.user_id = users.id 
    ORDER BY posts.createdAt DESC
  `;
  db.all(query, [], (err, posts) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json(posts);
  });
});

// Create post
app.post('/api/posts', authenticateToken, (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Title and content required' });

  db.run('INSERT INTO posts (title, content, user_id) VALUES (?, ?, ?)', [title, content, req.user.id], function(err) {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.status(201).json({ id: this.lastID, title, content, user_id: req.user.id, author: req.user.username });
  });
});

// Update post
app.put('/api/posts/:id', authenticateToken, (req, res) => {
  const postId = req.params.id;
  const { title, content } = req.body;
  
  db.get('SELECT * FROM posts WHERE id = ?', [postId], (err, post) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.user_id !== req.user.id) return res.status(403).json({ error: 'Unauthorized' });
    
    db.run('UPDATE posts SET title = ?, content = ? WHERE id = ?', [title, content, postId], (err) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      res.json({ message: 'Post updated' });
    });
  });
});

// Delete post
app.delete('/api/posts/:id', authenticateToken, (req, res) => {
  const postId = req.params.id;
  db.get('SELECT * FROM posts WHERE id = ?', [postId], (err, post) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.user_id !== req.user.id) return res.status(403).json({ error: 'Unauthorized' });
    
    db.run('DELETE FROM posts WHERE id = ?', [postId], (err) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      // Delete associated comments
      db.run('DELETE FROM comments WHERE post_id = ?', [postId]);
      res.json({ message: 'Post deleted' });
    });
  });
});

// --- COMMENTS ROUTES ---

// Get comments for a post
app.get('/api/posts/:id/comments', (req, res) => {
  const postId = req.params.id;
  const query = `
    SELECT comments.*, users.username as author 
    FROM comments 
    JOIN users ON comments.user_id = users.id 
    WHERE comments.post_id = ? 
    ORDER BY comments.createdAt ASC
  `;
  db.all(query, [postId], (err, comments) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json(comments);
  });
});

// Add comment
app.post('/api/posts/:id/comments', authenticateToken, (req, res) => {
  const postId = req.params.id;
  const { content } = req.body;
  if (!content) return res.status(400).json({ error: 'Content required' });

  db.get('SELECT * FROM posts WHERE id = ?', [postId], (err, post) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (!post) return res.status(404).json({ error: 'Post not found' });

    db.run('INSERT INTO comments (content, post_id, user_id) VALUES (?, ?, ?)', [content, postId, req.user.id], function(err) {
      if (err) return res.status(500).json({ error: 'Database error' });
      res.status(201).json({ id: this.lastID, content, post_id: postId, user_id: req.user.id, author: req.user.username });
    });
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Blog platform server running on http://localhost:${PORT}`);
});
