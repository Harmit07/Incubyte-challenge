import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { PrismaUserRepository } from '../repositories/user.repository';
import { AuthService } from '../services/auth.service';

export function createAuthRouter(): Router {
  const router = Router();
  const userRepository = new PrismaUserRepository();
  const authService = new AuthService(userRepository);
  const authController = new AuthController(authService);

  router.post('/register', authController.register);
  router.post('/login', authController.login);

  return router;
}
