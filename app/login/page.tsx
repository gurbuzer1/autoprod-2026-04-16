import { AuthForm } from '@/components/auth/AuthForm';

export const metadata = {
  title: 'Sign In — LoopLens',
};

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
