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

/**
 * @route GET /api/tokens/detailed/:tokenTicker
 * @desc Get detailed token supply in decimal format for debugging
 * @access Public
 */
router.get('/detailed/:tokenTicker', 
  validateTokenTicker, 
  tokenController.getDetailedTokenSupply.bind(tokenController)
);

export { router as tokenRoutes };