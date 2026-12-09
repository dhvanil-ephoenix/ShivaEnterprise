import { mutationOptions } from '@tanstack/react-query';
import { login, logout } from './service';

export const loginMutation = mutationOptions({
  mutationFn: ({ email, password }: { email: string; password: string }) => login(email, password)
});

export const logoutMutation = mutationOptions({
  mutationFn: () => logout()
});
