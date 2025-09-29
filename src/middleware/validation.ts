import { Request, Response, NextFunction } from 'express';

/**
 * Validate token address format
 */
export const validateTokenTicker = (req: Request, res: Response, next: NextFunction): void => {
  const { tokenTicker } = req.params;
  
  if (!tokenTicker) {
    res.status(400).json({
      success: false,
      error: 'Token ticker is required',
      message: 'Please provide a valid token ticker'
    });
    return;
  }

  // Basic validation - adjust based on your blockchain requirements
  if (tokenTicker.length < 3 || tokenTicker.length > 10) {
    res.status(400).json({
      success: false,
      error: 'Invalid token ticker format',
      message: 'Token ticker must be between 3 and 10 characters'
    });
    return;
  }

  // Check for valid characters (alphanumeric)
  if (!/^[A-Za-z0-9]+$/.test(tokenTicker)) {
    res.status(400).json({
      success: false,
      error: 'Invalid token ticker format',
      message: 'Token ticker must contain only alphanumeric characters'
    });
    return;
  }

  next();
};
