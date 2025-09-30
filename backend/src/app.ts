import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth.js';
import { userRouter } from './routes/user.js';
import { fundsRouter } from './routes/funds.js';
import { holdingsRouter } from './routes/holdings.js';
import { ordersRouter } from './routes/orders.js';
import { tradesRouter } from './routes/trades.js';
import { marketRouter } from './routes/market.js';
import { healthRouter } from './routes/health.js';

export const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Mount routes
app.use('/api/auth', authRouter);
app.use('/api/user', userRouter);
app.use('/api/funds', fundsRouter);
app.use('/api/holdings', holdingsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/trades', tradesRouter);
app.use('/api/market', marketRouter);
app.use('/', healthRouter);


