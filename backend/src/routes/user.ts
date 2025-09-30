import { Router, type Request, type Response } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { usersById } from '../data/stores.js';
import { nowIso } from '../utils.js';
import type { User } from '../types.js';

export const userRouter = Router();

// GET /api/user/profile
userRouter.get('/profile', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as User;
  return res.status(200).json(user);
});

// PUT /api/user/profile
userRouter.put('/profile', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as User;
  const { username } = req.body ?? {};
  if (!username || typeof username !== 'string') {
    return res.status(400).json({ error: 'username is required' });
  }
  user.username = username;
  user.updatedAt = nowIso();
  usersById.set(user.id, user);
  return res.status(200).json(user);
});

// POST /api/user/kyc
userRouter.post('/kyc', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as User;
  const { documents } = req.body ?? {};
  if (!Array.isArray(documents) || documents.some((d) => typeof d !== 'string')) {
    return res.status(400).json({ error: 'documents must be an array of base64 strings' });
  }
  user.kycDocuments = documents;
  user.kycStatus = 'pending';
  user.updatedAt = nowIso();
  usersById.set(user.id, user);
  return res.status(200).json({ message: 'KYC submitted', status: user.kycStatus });
});

// GET /api/user/kyc-status
userRouter.get('/kyc-status', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as User;
  return res.status(200).json({ status: user.kycStatus });
});


