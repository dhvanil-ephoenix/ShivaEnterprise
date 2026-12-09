'use client';

import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { usePathname, useRouter } from 'next/navigation';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { useAppForm } from '@/lib/form';
import { createOrganizationMutation, renameOrganizationMutation } from '../api/mutations';
import { useOrganizationTransition } from './organization-transition';

const organizationSchema = z.object({
  name: z.string().min(1, 'Organization name is required')
});

export function OrganizationDialog({
  mode,
  currentName,
  onOpenChange
}: {
  mode: 'create' | 'rename' | null;
  currentName?: string;
  onOpenChange: (open: boolean) => void;
}) {
  const isRename = mode === 'rename';
  const route = usePathname();
  const router = useRouter();
  const startTransition = useOrganizationTransition();

  const createMutation = useMutation({
    ...createOrganizationMutation,
    onSuccess: (destination) => {
      onOpenChange(false);
      if (destination === route) router.refresh();
      else router.replace(destination);
    },
    onError: () => toast.error("Couldn't create organization. Try again.")
  });

  const renameMutation = useMutation({
    ...renameOrganizationMutation,
    onSuccess: (...args) => {
      renameOrganizationMutation.onSuccess?.(...args);
      onOpenChange(false);
    },
    onError: () => toast.error("Couldn't rename organization. Try again.")
  });

  const form = useAppForm({
    defaultValues: { name: isRename ? (currentName ?? '') : '' },
    validators: { onSubmit: organizationSchema },
    onSubmit: async ({ value }) => {
      if (isRename) {
        await renameMutation.mutateAsync(value.name).catch(() => {});
      } else {
        startTransition(async () => {
          await createMutation.mutateAsync({ name: value.name, route }).catch(() => {});
        });
      }
    }
  });

  const isPending = createMutation.isPending || renameMutation.isPending;

  return (
    <Dialog open={mode !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isRename ? 'Rename organization' : 'Create organization'}</DialogTitle>
          <DialogDescription>
            {isRename
              ? 'Update this organization’s display name.'
              : 'Start a new, empty catalog under a separate organization.'}
          </DialogDescription>
        </DialogHeader>

        <form
          id='organization-dialog-form'
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit();
          }}
        >
          <FieldGroup>
            <form.AppField
              name='name'
              children={(field) => (
                <field.TextField label='Name' required placeholder='e.g. Acme Machinery' />
              )}
            />
          </FieldGroup>
        </form>

        <DialogFooter>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <LoadingButton loading={isPending} type='submit' form='organization-dialog-form'>
            {isRename ? 'Save' : 'Create'}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
