'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import Link from 'next/link';
import { ShieldCheck, Phone, Mail, User, Lock, MapPin, Building2 } from 'lucide-react';
import { serializeClientBio } from '@/lib/auth/profile-utils';

const signupSchema = z.object({
  role: z.enum(['client', 'contractor']),
  full_name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  phone: z
    .string()
    .min(10, 'Phone number must be at least 10 digits')
    .refine((val) => {
      const digits = val.replace(/\D/g, '');
      return digits.length === 10;
    }, 'Please enter a valid 10-digit mobile number'),
  aadhaar: z
    .string()
    .min(12, 'Aadhaar must be 12 digits')
    .refine((val) => {
      const digits = val.replace(/\D/g, '');
      return digits.length === 12;
    }, 'Aadhaar must be exactly 12 digits'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  city: z.string().optional(),
  company_name: z.string().optional(),
});

type SignupFormData = z.infer<typeof signupSchema>;

export function SignupForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      role: 'client',
      full_name: '',
      email: '',
      phone: '',
      aadhaar: '',
      password: '',
      city: '',
      company_name: '',
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (data: SignupFormData) => {
    setIsLoading(true);
    try {
      const supabase = createClient();
      const cleanedPhone = data.phone.replace(/\D/g, '');
      const cleanedAadhaar = data.aadhaar.replace(/\D/g, '');

      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            role: data.role,
            full_name: data.full_name,
            phone: cleanedPhone,
            aadhaar: cleanedAadhaar,
            city: data.city || null,
            company_name: data.company_name || null,
          },
        },
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      // Update profile with contact metadata in bio for fast access & verification
      if (authData?.user) {
        const bioData = serializeClientBio({
          phone: cleanedPhone,
          aadhaar: cleanedAadhaar,
          email: data.email,
        });

        await supabase
          .from('profiles')
          .update({
            bio: bioData,
            city: data.city || null,
            company_name: data.company_name || null,
          })
          .eq('id', authData.user.id);
      }

      toast.success('Account created successfully!');
      const dashboard = data.role === 'contractor' ? '/contractor' : '/client';
      router.push(dashboard);
      router.refresh();
    } catch {
      toast.error('An unexpected error occurred during signup');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-lg mx-auto shadow-md border-border">
      <CardHeader className="text-center pb-4">
        <CardTitle className="text-2xl font-bold tracking-tight">Create an account</CardTitle>
        <CardDescription>
          Join India&apos;s verified construction marketplace
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Role Toggle */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Account Type
            </Label>
            <Tabs
              value={selectedRole}
              onValueChange={(val) => setValue('role', val as 'client' | 'contractor')}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="client">Client (Hire)</TabsTrigger>
                <TabsTrigger value="contractor">Contractor (Work)</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Full Name */}
          <div className="space-y-1.5">
            <Label htmlFor="full_name" className="text-xs font-medium flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-muted-foreground" /> Full Name
            </Label>
            <Input
              id="full_name"
              placeholder="e.g. Ramesh Kumar"
              {...register('full_name')}
            />
            {errors.full_name && (
              <p className="text-xs text-destructive">{errors.full_name.message}</p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs font-medium flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-muted-foreground" /> Email Address
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              {...register('email')}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          {/* Phone & Aadhaar side-by-side or stacked */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Phone */}
            <div className="space-y-1.5">
              <Label htmlFor="phone" className="text-xs font-medium flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-muted-foreground" /> Phone Number
              </Label>
              <div className="relative flex rounded-md">
                <span className="inline-flex items-center px-2.5 rounded-l-md border border-r-0 border-input bg-muted text-xs text-muted-foreground">
                  +91
                </span>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="98220 12345"
                  className="rounded-l-none"
                  {...register('phone')}
                />
              </div>
              {errors.phone && (
                <p className="text-xs text-destructive">{errors.phone.message}</p>
              )}
            </div>

            {/* Aadhaar Number */}
            <div className="space-y-1.5">
              <Label htmlFor="aadhaar" className="text-xs font-medium flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-accent" /> Aadhaar Number
              </Label>
              <Input
                id="aadhaar"
                placeholder="1234 5678 9012"
                maxLength={14}
                {...register('aadhaar')}
              />
              {errors.aadhaar && (
                <p className="text-xs text-destructive">{errors.aadhaar.message}</p>
              )}
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded-md border border-border/50">
            🔒 Aadhaar & phone verify identity for contractor tenders and secure escrow milestones.
          </p>

          {/* Password */}
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-xs font-medium flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-muted-foreground" /> Password
            </Label>
            <Input
              id="password"
              type="password"
              placeholder="Minimum 8 characters"
              {...register('password')}
            />
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password.message}</p>
            )}
          </div>

          {/* City */}
          <div className="space-y-1.5">
            <Label htmlFor="city" className="text-xs font-medium flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground" /> City
            </Label>
            <Input
              id="city"
              placeholder="e.g. Nagpur"
              {...register('city')}
            />
          </div>

          {/* Company Name for Contractor */}
          {selectedRole === 'contractor' && (
            <div className="space-y-1.5">
              <Label htmlFor="company_name" className="text-xs font-medium flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-muted-foreground" /> Company / Business Name
              </Label>
              <Input
                id="company_name"
                placeholder="Your company or trade name"
                {...register('company_name')}
              />
            </div>
          )}

          <Button type="submit" className="w-full mt-2 font-semibold" disabled={isLoading}>
            {isLoading ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Already have an account?{' '}
          <Link href="/login" className="text-primary font-medium underline hover:no-underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
