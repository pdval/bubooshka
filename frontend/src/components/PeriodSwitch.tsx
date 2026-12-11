import { SegmentedControl } from '@mantine/core';

import type { PeriodKey } from '../utils/periods';

const LABELS: Record<PeriodKey, string> = {
  today: 'За сегодня',
  week: 'За неделю',
  month: 'За месяц',
};

const ALL_KEYS: readonly PeriodKey[] = ['today', 'week', 'month'];

interface PeriodSwitchProps {
  value: PeriodKey;
  onChange: (key: PeriodKey) => void;
  /** Какие периоды показывать и в каком порядке; по умолчанию все три. */
  keys?: readonly PeriodKey[];
}

/** Переключатель периода («За сегодня», «За неделю», «За месяц») для страниц «Расходы» и «Диаграммы». */
export function PeriodSwitch({ value, onChange, keys = ALL_KEYS }: PeriodSwitchProps) {
  return (
    <SegmentedControl
      value={value}
      onChange={(next) => onChange(next as PeriodKey)}
      data={keys.map((key) => ({ value: key, label: LABELS[key] }))}
    />
  );
}
