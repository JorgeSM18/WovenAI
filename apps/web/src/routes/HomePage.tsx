import { categoryLabel, greeting } from '@woven/core';
import { useAuth, useForgottenGarments, useGarmentCount } from '@woven/data';
import { ForgottenPiecesSection, StatCard, TodayLookCard } from '@woven/ui';
import { useNavigate } from 'react-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';

// Side-by-side hero + stat from this width (same breakpoint as the top nav).
const WIDE_MIN_WIDTH = 768;

/** Web Home: today's look slot, wardrobe count and forgotten pieces — the mobile
 *  Home laid out in two columns on wide screens. */
export function HomePage() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const navigate = useNavigate();
  const forgotten = useForgottenGarments(userId);
  const garmentCount = useGarmentCount(userId);
  const wide = useWindowDimensions().width >= WIDE_MIN_WIDTH;

  return (
    <ScrollView className="flex-1">
      <View className="gap-md p-md">
        <View className={wide ? 'flex-row gap-md' : 'gap-md'}>
          <TodayLookCard greeting={greeting(new Date().getHours())} className="flex-[2]" />
          <View className={wide ? 'flex-1' : undefined}>
            <StatCard
              label="Prendas en tu armario"
              value={garmentCount.isSuccess ? String(garmentCount.data) : '—'}
            />
          </View>
        </View>

        <ForgottenPiecesSection
          items={(forgotten.data ?? []).map((garment) => ({
            id: garment.id,
            name: garment.name,
            category: garment.categoryName && categoryLabel(garment.categoryName),
            imageUri: garment.thumbnailUrl,
            isFavorite: garment.isFavorite,
          }))}
          onOpen={(id) => {
            void navigate(`/garment/${id}`);
          }}
          cardWidth={wide ? 180 : 140}
        />
      </View>
    </ScrollView>
  );
}
