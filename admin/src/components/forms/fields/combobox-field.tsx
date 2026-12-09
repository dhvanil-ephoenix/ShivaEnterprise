'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { useFieldContext, useFieldInvalid, type BaseFieldProps } from '@/lib/form-context';

type ComboboxOption = { value: string; label: string; disabled?: boolean };

/** Searchable select — Popover + Command per the shadcn combobox pattern. */
export function ComboboxField({
  label,
  description,
  required,
  disabled,
  options = [],
  groups,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search...',
  emptyMessage = 'No results found.'
}: BaseFieldProps & {
  disabled?: boolean;
  options?: ComboboxOption[];
  groups?: { value: string; label: string; options: ComboboxOption[] }[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
}) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const [open, setOpen] = React.useState(false);
  const selectedGroup = groups?.find(group => group.options.some(option => option.value === field.state.value));
  const selected = (selectedGroup?.options ?? options).find(option => option.value === field.state.value);
  const selectedLabel = selectedGroup && selected ? `${selectedGroup.label} / ${selected.label}` : selected?.label;
  const listboxId = `${field.name}-listbox`;

  function renderOption(option: ComboboxOption, group?: string) {
    return (
      <CommandItem
        key={option.value}
        value={option.value}
        disabled={option.disabled}
        keywords={group ? [option.label, group] : [option.label]}
        onSelect={() => {
          field.handleChange(option.value);
          setOpen(false);
        }}
      >
        <Icons.check
          className={cn('mr-2 h-4 w-4', field.state.value === option.value ? 'opacity-100' : 'opacity-0')}
        />
        {option.label}
      </CommandItem>
    );
  }

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>
        {label}
        {required && ' *'}
      </FieldLabel>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) field.handleBlur();
        }}
      >
        <PopoverTrigger
          render={
            <Button
              disabled={disabled}
              id={field.name}
              variant='outline'
              role='combobox'
              aria-controls={listboxId}
              aria-expanded={open}
              aria-invalid={isInvalid}
              aria-describedby={isInvalid ? `${field.name}-error` : undefined}
              className={cn(
                'w-full justify-between font-normal',
                !selected && 'text-muted-foreground'
              )}
            />
          }
        >
          {selectedLabel ?? placeholder}
          <Icons.chevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
        </PopoverTrigger>
        <PopoverContent className='w-(--anchor-width) p-0'>
          <Command>
            <CommandInput placeholder={searchPlaceholder} />
            <CommandList id={listboxId}>
              <CommandEmpty>{emptyMessage}</CommandEmpty>
              {options.length > 0 && <CommandGroup>{options.map(option => renderOption(option))}</CommandGroup>}
              {groups?.map(group => (
                <CommandGroup
                  key={group.value}
                  value={group.value}
                  heading={<span className='block rounded-sm bg-foreground/10 px-2 py-1 font-semibold text-foreground'>{group.label}</span>}
                >
                  {group.options.map(option => renderOption(option, group.label))}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}
