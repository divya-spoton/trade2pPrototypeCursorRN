import { Router, type Request, type Response } from 'express';
import { usersById } from '../data/stores.js';
import { nowIso, generateToken } from '../utils.js';
import type { User } from '../types.js';

export const authRouter = Router();

// POST /api/auth/register
authRouter.post('/register', (req: Request, res: Response) => {
  const { firebaseUid, email, fullName, username, pan, bankAccount } = req.body ?? {};
  console.log("authRouter /register", req.body);
  if (!firebaseUid || typeof firebaseUid !== 'string') {
    return res.status(400).json({ error: 'firebaseUid is required' });
  }
  if (usersById.has(firebaseUid)) {
    const existing = usersById.get(firebaseUid)!;
    return res.status(200).json(existing);
  }
  if (!email || !fullName || !username || !pan || !bankAccount) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const token = generateToken(firebaseUid);
  const user: User = {
    id: firebaseUid,
    firebaseUid,
    phone: '9999999999', // Placeholder
    email,
    fullName,
    username,
    pan,
    bankAccount,
    token,
    kycStatus: 'unverified',
    kycDocuments: [],
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  usersById.set(firebaseUid, user);
  return res.status(201).json(user);
});

// POST /api/auth/login
authRouter.post('/login', (req: Request, res: Response) => {
  const { firebaseUid } = req.body ?? {};
  if (!firebaseUid || typeof firebaseUid !== 'string') {
    return res.status(400).json({ error: 'firebaseUid is required' });
  }
  const existing = usersById.get(firebaseUid);
  if (!existing) {
    return res.status(404).json({ error: 'User not found. Please register.' });
  }
  return res.status(200).json(existing);
});


