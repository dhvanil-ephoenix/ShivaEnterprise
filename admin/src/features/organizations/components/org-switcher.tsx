'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { usePathname, useRouter } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { Icons } from '@/components/icons';
import { myOrganizationsQueryOptions } from '../api/queries';
import { switchOrganizationMutation } from '../api/mutations';
import { OrganizationDialog } from './organization-dialog';
import type { Organization } from '../api/types';
import { useOrganizationTransition } from './organization-transition';

export function OrgSwitcher({
  activeOrganization
}: {
  activeOrganization: { id: string; name: string } | null;
}) {
  const [dialogMode, setDialogMode] = useState<'create' | 'rename' | null>(null);
  const route = usePathname();
  const router = useRouter();
  const startTransition = useOrganizationTransition();

  const { data: organizations = [] } = useQuery(myOrganizationsQueryOptions());

  const switchMutation = useMutation({
    ...switchOrganizationMutation,
    onSuccess: (destination) => {
      if (destination === route) router.refresh();
      else router.replace(destination);
    },
    onError: () => toast.error("Couldn't switch organization. Try again.")
  });

  const label = activeOrganization?.name ?? 'Select organization';

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              render={
                <SidebarMenuButton
                  size='lg'
                  className='data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground'
                />
              }
            >
              <div className='bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg'>
                <Icons.brand2 className='size-4' />
              </div>
              <div className='flex flex-col gap-0.5 leading-none group-data-[collapsible=icon]:hidden'>
                <span className='truncate font-medium'>{label}</span>
              </div>
              <Icons.chevronsUpDown className='ml-auto size-4 group-data-[collapsible=icon]:hidden' />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className='w-(--anchor-width) min-w-56 rounded-lg'
              side='bottom'
              align='start'
              sideOffset={4}
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel className='text-muted-foreground text-xs'>
                  Organizations
                </DropdownMenuLabel>
                {organizations.map((org: Organization) => (
                  <DropdownMenuItem
                    key={org.id}
                    onClick={() => {
                      if (org.id === activeOrganization?.id || switchMutation.isPending) return;
                      startTransition(async () => {
                        await switchMutation.mutateAsync({ organizationId: org.id, route }).catch(() => {});
                      });
                    }}
                  >
                    <Icons.check
                      className={
                        org.id === activeOrganization?.id
                          ? 'mr-2 h-4 w-4 opacity-100'
                          : 'mr-2 h-4 w-4 opacity-0'
                      }
                    />
                    {org.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                {activeOrganization && (
                  <DropdownMenuItem onClick={() => setDialogMode('rename')}>
                    <Icons.edit className='mr-2 h-4 w-4' /> Rename organization
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => setDialogMode('create')}>
                  <Icons.add className='mr-2 h-4 w-4' /> Create organization
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      <OrganizationDialog
        mode={dialogMode}
        currentName={activeOrganization?.name}
        onOpenChange={(open) => !open && setDialogMode(null)}
      />
    </>
  );
}
