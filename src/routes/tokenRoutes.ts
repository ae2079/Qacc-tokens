import { Router } from 'express';
import { TokenController } from '../controllers/TokenController';
import { validateTokenTicker } from '../middleware/validation';

const router = Router();
const tokenController = new TokenController();

/**
 * @route GET /api/tokens/circulating-supply/:tokenTicker
 * @desc Get circulating supply for a specific token
 * @access Public
 */
router.get('/circulating-supply/:tokenTicker', 
  validateTokenTicker, 
  tokenController.getCirculatingSupply.bind(tokenController)
);

/**
 * @route GET /api/tokens/supply/:tokenTicker
 * @desc Get total supply for a specific token
 * @access Public
 */
router.get('/supply/:tokenTicker', 
  validateTokenTicker, 
  tokenController.getTotalSupply.bind(tokenController)
);

export { router as tokenRoutes };
