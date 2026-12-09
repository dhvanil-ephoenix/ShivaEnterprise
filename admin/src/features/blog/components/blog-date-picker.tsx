'use client';

import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export function BlogDatePicker({ id = 'blog-card-date', value, disabled, onChange }: {
  id?: string;
  value: string | null;
  disabled: boolean;
  onChange: (date: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = value ? parseISO(value) : undefined;
  return (
    <div className='grid gap-1.5 text-sm font-medium'>
      <label htmlFor={id}>Date</label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger render={<Button id={id} type='button' disabled={disabled} variant='outline' className='w-full justify-start font-normal' />}>
          <Icons.calendar aria-hidden='true' />
          {selected ? format(selected, 'PPP') : 'Pick a date'}
        </PopoverTrigger>
        <PopoverContent className='w-auto p-0' align='start'>
          <Calendar mode='single' required selected={selected} defaultMonth={selected} autoFocus onSelect={(date) => {
            if (!date) return;
            onChange(format(date, 'yyyy-MM-dd'));
            setOpen(false);
          }} />
        </PopoverContent>
      </Popover>
    </div>
  );
}
