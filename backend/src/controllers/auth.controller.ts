import type { NextFunction, Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { loginSchema, registerSchema } from '../validators/auth.validator';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const payload = registerSchema.parse(req.body);
      const result = await this.authService.register(payload);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  login = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const payload = loginSchema.parse(req.body);
      const result = await this.authService.login(payload);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}
