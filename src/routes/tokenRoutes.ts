import { Router } from 'express';
import { TokenController } from '../controllers/TokenController';
import { validateTokenTicker } from '../middleware/validation';

const router = Router();
const tokenController = new TokenController();

/**
 * @route GET /api/tokens/supply/:tokenTicker
 * @desc Get token supply in wei format (Giveth-style)
 * @access Public
 */
router.get('/supply/:tokenTicker', 
  validateTokenTicker, 
  tokenController.getTotalSupply.bind(tokenController)
);

export { router as tokenRoutes };