// /api/admin-update-user.js
// Смена пароля юзера через Firebase Admin SDK
// Доступ только для админа (проверка ID-токена Firebase)

const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

// Проверка админа по подписанному токену Firebase (подделать нельзя)
async function verifyAdmin(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return false;
  try {
    const decoded = await admin.auth().verifyIdToken(token);
    return decoded.email === 'dordyak@gmail.com' && decoded.email_verified === true;
  } catch (e) {
    return false;
  }
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  try {
    if (!(await verifyAdmin(req))) {
      return res.status(403).json({ ok: false, error: 'Access denied' });
    }

    const { targetUid, password } = req.body;
    if (!targetUid || !password) {
      return res.status(400).json({ ok: false, error: 'Missing required fields' });
    }

    if (password.length < 6) {
      return res.status(400).json({ ok: false, error: 'Password must be at least 6 characters' });
    }

    // Update password
    await admin.auth().updateUser(targetUid, { password });

    return res.status(200).json({ ok: true, message: 'Password updated' });
  } catch (err) {
    console.error('admin-update-user error:', err);
    return res.status(500).json({ ok: false, error: err.message });
  }
};
