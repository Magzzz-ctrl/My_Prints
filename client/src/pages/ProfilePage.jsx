import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useAuthStore } from '../store/useAuthStore';
import { LANGUAGES } from '../utils/i18n';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export function ProfilePage() {
  const { user, updateProfile } = useAuthStore();
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit } = useForm({
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
      preferredLanguage: user?.preferredLanguage || 'en',
      line1: user?.address?.line1 || '',
      city: user?.address?.city || '',
      state: user?.address?.state || '',
      postalCode: user?.address?.postalCode || '',
    },
  });

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      await updateProfile({
        name: values.name,
        phone: values.phone,
        preferredLanguage: values.preferredLanguage,
        address: {
          fullName: values.name,
          phone: values.phone,
          line1: values.line1,
          city: values.city,
          state: values.state,
          postalCode: values.postalCode,
          country: 'India',
        },
      });
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Profile & Preferences</h1>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
        </div>
        <Badge className="capitalize">{user?.role}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Personal Details & Default Shipping</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium">Full Name</label>
              <Input {...register('name')} />
            </div>
            <div>
              <label className="text-xs font-medium">Phone</label>
              <Input {...register('phone')} />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium">Preferred AI Assistant Language</label>
              <select
                {...register('preferredLanguage')}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} ({l.native})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium">Address Line 1</label>
              <Input {...register('line1')} placeholder="Street, apartment, landmark" />
            </div>
            <div>
              <label className="text-xs font-medium">City</label>
              <Input {...register('city')} />
            </div>
            <div>
              <label className="text-xs font-medium">State</label>
              <Input {...register('state')} />
            </div>
            <div>
              <label className="text-xs font-medium">Postal Code</label>
              <Input {...register('postalCode')} />
            </div>
            <div className="sm:col-span-2 pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
