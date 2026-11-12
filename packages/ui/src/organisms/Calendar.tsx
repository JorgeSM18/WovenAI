import { MONTH_NAMES_ES, monthGrid, shiftMonth, toIsoDate, WEEKDAYS_ES } from '@woven/core';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '../atoms/Icon';
import { IconButton } from '../atoms/IconButton';
import { Text } from '../atoms/Text';
import { cn } from '../utils/cn';

export type CalendarProps = {
  /** Selected ISO date (YYYY-MM-DD) or ''. */
  value: string;
  onChange: (value: string) => void;
  /** Days before this ISO date can't be picked (e.g. an end date). */
  minDate?: string;
};

function todayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Month calendar (Monday first, Spanish) in the Woven style. */
export function Calendar({ value, onChange, minDate }: CalendarProps) {
  const today = todayIso();
  const anchor = value || minDate || today;
  const [view, setView] = useState({
    year: Number(anchor.slice(0, 4)),
    month: Number(anchor.slice(5, 7)) - 1,
  });
  const weeks = monthGrid(view.year, view.month);
  const monthLabel = `${MONTH_NAMES_ES[view.month]} ${view.year}`;

  return (
    <View className="gap-sm">
      <View className="flex-row items-center justify-between">
        <IconButton
          icon={<Icon name="chevron-left" />}
          accessibilityLabel="Mes anterior"
          onPress={() => setView(shiftMonth(view.year, view.month, -1))}
        />
        <Text variant="title-sm" className="text-on-surface" accessibilityLiveRegion="polite">
          {monthLabel}
        </Text>
        <IconButton
          icon={<Icon name="chevron-right" />}
          accessibilityLabel="Mes siguiente"
          onPress={() => setView(shiftMonth(view.year, view.month, 1))}
        />
      </View>

      <View className="flex-row">
        {WEEKDAYS_ES.map((weekday) => (
          <View key={weekday} className="flex-1 items-center py-xs">
            <Text variant="label-caps" className="text-on-surface-variant">
              {weekday}
            </Text>
          </View>
        ))}
      </View>

      {weeks.map((week, index) => (
        <View key={index} className="flex-row">
          {week.map((iso, day) => {
            if (!iso) return <View key={day} className="flex-1" />;
            const selected = iso === value;
            const disabled = Boolean(minDate && iso < minDate);
            const isToday = iso === today;
            return (
              <View key={iso} className="flex-1 items-center">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${Number(iso.slice(8))} de ${MONTH_NAMES_ES[view.month]}`}
                  accessibilityState={{ selected, disabled }}
                  disabled={disabled}
                  onPress={() => onChange(iso)}
                  className={cn(
                    'h-touch-target-min w-touch-target-min items-center justify-center rounded-full active:opacity-70',
                    selected && 'bg-primary',
                    !selected && isToday && 'border border-primary',
                    disabled && 'opacity-30',
                  )}
                >
                  <Text
                    variant="body-md"
                    className={selected ? 'text-on-primary' : 'text-on-surface'}
                  >
                    {Number(iso.slice(8))}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}
