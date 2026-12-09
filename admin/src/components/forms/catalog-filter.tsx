'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Icons } from '@/components/icons';

type CatalogFilterProps = {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
};

export function CatalogFilter({ label, value, options, onChange }: CatalogFilterProps) {
  return <Select value={value || '__all__'} onValueChange={next => {
    if (next !== null) onChange(next === '__all__' ? '' : next);
  }}>
    <SelectTrigger aria-label={label} className='min-w-36 max-w-60'>
      <SelectValue>{options.find(option => option.value === value)?.label ?? label}</SelectValue>
    </SelectTrigger>
    <SelectContent alignItemWithTrigger={false}>
      {options.map(option => <SelectItem key={option.value || '__all__'} value={option.value || '__all__'}>{option.label}</SelectItem>)}
    </SelectContent>
  </Select>;
}

export function SearchableCatalogFilter({
  label,
  value,
  options,
  onChange,
  selectedLabel,
  searchPlaceholder
}: CatalogFilterProps & { selectedLabel?: string; searchPlaceholder: string }) {
  const [open, setOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const displayedLabel = options.find(option => option.value === value)?.label ?? selectedLabel ?? label;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button
          type='button'
          variant='outline'
          aria-label={`${label}: ${displayedLabel}`}
          title={displayedLabel}
          className='min-w-36 max-w-60 justify-between font-normal'
        />}
      >
        <span className='min-w-0 truncate'>{displayedLabel}</span>
        <Icons.chevronsUpDown aria-hidden className='size-4 shrink-0 opacity-50' />
      </PopoverTrigger>
      <PopoverContent align='end' initialFocus={searchRef} className='max-w-(--available-width) gap-0 p-1'>
        <Command label={label}>
          <CommandInput ref={searchRef} aria-label={searchPlaceholder} placeholder={searchPlaceholder} />
          <CommandList className='max-h-[min(16rem,calc(var(--available-height)_-_3rem))]'>
            <CommandEmpty>No matching categories.</CommandEmpty>
            <CommandGroup>
              {options.map(option => (
                <CommandItem
                  key={option.value}
                  value={option.value || '__all__'}
                  keywords={[option.label]}
                  data-checked={option.value === value}
                  onSelect={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                >
                  <span className='min-w-0 wrap-anywhere whitespace-normal'>{option.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
