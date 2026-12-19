import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input, PasswordInput } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

const adminLoginSchema = z.object({
  email: z.string().email('Enter a valid admin email'),
  password: z.string().min(1, 'Password is required'),
});

export function AdminLoginPage() {
  const login = useAuthStore((s) => s.login);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(adminLoginSchema) });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const user = await login(values);
      if (user.role !== 'admin') {
        await logout();
        toast.error('Access denied: Only administrator accounts can sign in here.');
        return;
      }
      toast.success(`Welcome to My_Prints Admin Console, ${user.name}!`);
      navigate('/admin', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Admin sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[78vh] max-w-md items-center px-4 py-12">
      <Card className="w-full">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex items-center justify-center gap-2.5">
            <img
              src="/logo.jpg"
              alt="My_Prints Logo"
              className="h-10 w-14 rounded-lg object-contain bg-white px-1 py-0.5 border border-border/60 shadow-sm"
            />
            <span className="font-display text-xl font-bold tracking-tight">My_Prints</span>
          </div>
          <div className="flex justify-center pt-1">
            <Badge className="gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Store Owner & Admin Portal
            </Badge>
          </div>
          <CardTitle className="text-2xl pt-1">Admin Sign In</CardTitle>
          <p className="text-xs text-muted-foreground">
            Manage all customer orders, shipping addresses, garment specs, mockups, and payment records.
          </p>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Admin Email</label>
              <Input
                type="email"
                placeholder="admin@myprints.in"
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-red-400">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">Password</label>
              <PasswordInput
                placeholder="••••••••"
                {...register('password')}
              />
              {errors.password && (
                <p className="text-xs text-red-400">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full gap-2" disabled={submitting}>
              <ShieldCheck className="h-4 w-4" />
              {submitting ? 'Verifying Admin...' : 'Access Admin Console'}
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground">
            Customer account?{' '}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Go to Customer Login
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
