import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from './db.js';

export const authRouter = Router();

// creates the login token and the user details we send back
function reply(res, user, status = 200) {
  const data = { id: user.id, name: user.name, email: user.email, role: user.role };
  const token = jwt.sign(data, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.status(status).json({ token, user: data });
}

authRouter.post('/signup', async (req, res) => {
  const { email, password, name } = req.body ?? {};
  if (!email || !password || !name || password.length < 6) {
    return res.status(400).json({ error: 'Name, email and a password of 6+ characters are required' });
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    // role is not taken from the request, so nobody can sign up as admin
    const [result] = await db.query(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, hash]
    );
    reply(res, { id: result.insertId, name, email, role: 'fan' }, 201);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email already registered' });
    }
    console.error(err.message);
    res.status(500).json({ error: 'Signup failed' });
  }
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  reply(res, user);
});

// protects routes that need a logged-in user
export function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
}

// use after requireAuth
export function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admins only' });
  }
  next();
}
