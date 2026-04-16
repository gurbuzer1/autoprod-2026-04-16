import { AuthForm } from '@/components/auth/AuthForm';

export const metadata = {
  title: 'Create Account — LoopLens',
};

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
