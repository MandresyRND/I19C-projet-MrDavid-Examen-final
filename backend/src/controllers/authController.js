const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { isValidEmail, requireString } = require('../utils/validators');

exports.register = async (req, res, next) => {
  try {
    const { nom, email, mot_de_passe } = req.body;
    if (!nom || !nom.trim() || !email || !mot_de_passe) {
      return res.status(400).json({ error: true, code: 'MISSING_FIELDS', message: 'Nom, email et mot de passe sont requis.' });
    }
    const nomError = requireString(nom, { label: 'Le nom', maxLength: 100 });
    if (nomError) {
      return res.status(400).json({ error: true, code: 'INVALID_NAME', message: nomError });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: true, code: 'INVALID_EMAIL', message: 'Adresse email invalide.' });
    }
    if (mot_de_passe.length < 6) {
      return res.status(400).json({ error: true, code: 'PASSWORD_TOO_SHORT', message: 'Le mot de passe doit contenir au moins 6 caractères.' });
    }

    const [existing] = await pool.query('SELECT id FROM utilisateurs WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: true, code: 'EMAIL_TAKEN', message: 'Un compte existe déjà avec cet email.' });
    }

    const hash = await bcrypt.hash(mot_de_passe, 10);
    const [result] = await pool.query(
      "INSERT INTO utilisateurs (nom, email, mot_de_passe, role) VALUES (?, ?, ?, 'client')",
      [nom, email, hash]
    );

    const payload = { id: result.insertId, nom, email, role: 'client' };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '12h' });

    res.status(201).json({ token, user: payload });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, mot_de_passe } = req.body;
    if (!email || !mot_de_passe) {
      return res.status(400).json({ error: true, code: 'MISSING_FIELDS', message: 'Email et mot de passe requis.' });
    }

    const [rows] = await pool.query(
      'SELECT * FROM utilisateurs WHERE email = ? AND actif = 1',
      [email]
    );
    const user = rows[0];

    if (!user) {
      return res.status(401).json({ error: true, code: 'INVALID_CREDENTIALS', message: 'Identifiants incorrects.' });
    }

    const valid = await bcrypt.compare(mot_de_passe, user.mot_de_passe);
    if (!valid) {
      return res.status(401).json({ error: true, code: 'INVALID_CREDENTIALS', message: 'Identifiants incorrects.' });
    }

    const payload = { id: user.id, nom: user.nom, email: user.email, role: user.role };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '12h' });

    res.json({ token, user: payload });
  } catch (error) {
    next(error);
  }
};

exports.me = async (req, res) => {
  res.json({ user: req.user });
};
