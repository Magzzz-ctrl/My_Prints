import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { api } from '../api/axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

const schema = z.object({
  email: z.string().email('Valid email is required'),
});

export function ForgotPasswordPage() {
  const [devToken, setDevToken] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password', values);
      toast.success(res.data.message);
      if (res.data.devResetToken) {
        setDevToken(res.data.devResetToken);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Request failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Forgot Password</CardTitle>
          <p className="text-sm text-muted-foreground">
            Enter your account email to generate a reset token.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Input type="email" placeholder="you@example.com" {...register('email')} />
              {errors.email && (
                <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Generating...' : 'Send Reset Link'}
            </Button>
          </form>

          {devToken && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs space-y-2">
              <p className="font-semibold text-emerald-400">
                Zero-Cost Dev Mode Reset Token:
              </p>
              <code className="block break-all text-foreground">{devToken}</code>
              <Link
                to={`/reset-password?token=${devToken}`}
                className="inline-block font-semibold text-primary hover:underline"
              >
                Continue to Reset Password →
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
