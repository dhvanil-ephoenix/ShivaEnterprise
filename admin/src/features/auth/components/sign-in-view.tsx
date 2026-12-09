'use client';

import { cn } from '@/lib/utils';
import { useAppForm } from '@/lib/form';
import { FieldGroup } from '@/components/ui/field';
import { useMutation } from '@tanstack/react-query';
import { ClientError } from 'graphql-request';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import Image from 'next/image';
import { toast } from 'sonner';
import * as z from 'zod';
import { loginMutation } from '../api/mutations';
import { InteractiveGridPattern } from './interactive-grid';

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required')
});

function getLoginErrorMessage(error: unknown) {
  const response = error instanceof ClientError ? error.response : undefined;
  const graphQLErrors = response?.errors ?? [];
  if (graphQLErrors.some((graphQLError) => graphQLError.message === 'Invalid credentials')) {
    return 'Invalid email or password';
  }
  if (error instanceof TypeError || response?.status === 503) {
    return 'Cannot reach the admin server. Check that the backend is running and try again.';
  }
  return 'The login service returned an error. Please try again shortly.';
}

export default function SignInViewPage() {
  const router = useRouter();
  const [navigating, startNavigation] = useTransition();

  const mutation = useMutation({
    ...loginMutation,
    onSuccess: () => startNavigation(() => router.replace('/dashboard/overview')),
    onError: (error) => {
      toast.error(getLoginErrorMessage(error));
    }
  });

  const form = useAppForm({
    defaultValues: { email: '', password: '' },
    validators: { onSubmit: loginSchema },
    onSubmit: async ({ value }) => {
      if (mutation.isPending || navigating) return;
      await mutation.mutateAsync(value).catch(() => {});
    }
  });

  return (
    <div className='relative flex min-h-screen flex-col items-center justify-center overflow-hidden md:grid lg:max-w-none lg:grid-cols-2 lg:px-0'>
      <div className='relative hidden h-full flex-col p-10 lg:flex dark:border-r'>
        <div className='absolute inset-0 bg-sidebar' />
        <div className='relative z-20'>
          <Image src='/brand/shiva-logo.png' alt='Shiva Enterprise' width={160} height={67} priority />
        </div>
        <InteractiveGridPattern
          className={cn(
            'mask-[radial-gradient(400px_circle_at_center,white,transparent)]',
            'inset-x-0 inset-y-[0%] h-full skew-y-12'
          )}
        />
        <div className='text-sidebar-foreground relative z-20 mt-auto'>
          <blockquote className='space-y-2'>
            <p className='text-lg'>Catalog admin panel</p>
          </blockquote>
        </div>
      </div>
      <div className='flex h-full items-center justify-center p-4 lg:p-8'>
        <div className='flex w-full max-w-sm flex-col items-center justify-center space-y-6'>
          <div className='space-y-2 text-center'>
            <h1 className='text-2xl font-semibold tracking-tight'>Sign in</h1>
            <p className='text-muted-foreground text-sm'>Enter your credentials to continue</p>
          </div>
          <form
            action='/auth/sign-in'
            method='post'
            className='w-full space-y-6'
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
          >
            <FieldGroup>
              <form.AppField
                name='email'
                children={(field) => (
                  <field.TextField
                    label='Email'
                    required
                    type='email'
                    placeholder='you@example.com'
                  />
                )}
              />
              <form.AppField
                name='password'
                children={(field) => <field.TextField label='Password' required type='password' />}
              />
              <form.AppForm>
                <form.SubmitButton className='w-full' loading={navigating}>
                  {mutation.isPending || navigating ? 'Signing in…' : 'Sign in'}
                </form.SubmitButton>
              </form.AppForm>
            </FieldGroup>
          </form>
        </div>
      </div>
    </div>
  );
}
