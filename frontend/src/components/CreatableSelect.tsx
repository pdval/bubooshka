import { type ComboboxItem, type MantineSize, type OptionsFilter, Select } from '@mantine/core';
import { useMemo, useState } from 'react';

const CREATE_VALUE = '$create';

interface CreatableSelectProps {
  label: string;
  placeholder: string;
  options: { value: string; label: string }[];
  /** Значение → наименование, по префиксу которого идёт поиск. */
  names: Map<string, string>;
  value: string | null;
  onChange: (value: string | null) => void;
  /** Вызывается, когда выбран пункт «+ Создать «…»». */
  onCreate: (name: string) => void;
  error?: string | null;
  clearable?: boolean;
  /** Подпись для скринридеров, если видимый label пустой (например, в ячейках таблицы). */
  ariaLabel?: string;
  size?: MantineSize;
}

/** Список с поиском по префиксу и пунктом «+ Создать «…»», если введённого названия нет в списке. */
export function CreatableSelect({
  label,
  placeholder,
  options,
  names,
  value,
  onChange,
  onCreate,
  error,
  clearable,
  ariaLabel,
  size,
}: CreatableSelectProps) {
  const [search, setSearch] = useState('');
  const query = search.trim();

  const data = useMemo(() => {
    const exists = options.some((option) => option.label.toLowerCase() === query.toLowerCase());
    if (query.length === 0 || exists) {
      return options;
    }
    return [...options, { value: CREATE_VALUE, label: `+ Создать «${query}»` }];
  }, [options, query]);

  const filter: OptionsFilter = ({ options: items, search: text }) => {
    const prefix = text.trim().toLowerCase();
    return (items as ComboboxItem[]).filter(
      (item) => item.value === CREATE_VALUE || (names.get(item.value) ?? '').toLowerCase().startsWith(prefix),
    );
  };

  return (
    <Select
      label={label}
      aria-label={ariaLabel}
      size={size}
      placeholder={placeholder}
      data={data}
      value={value}
      onChange={(next) => {
        if (next === CREATE_VALUE) {
          onCreate(query);
        } else {
          onChange(next);
        }
      }}
      onSearchChange={setSearch}
      filter={filter}
      error={error}
      clearable={clearable}
      searchable
      nothingFoundMessage="Ничего не найдено"
      maxDropdownHeight={240}
    />
  );
}
