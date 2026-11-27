/**
 * OfferCard — one shop reply on the compare screen (A5).
 *   type "available"   → in-stock, normal card
 *   type "can_arrange" → amber "can arrange" card with readyBy
 * Shows shop name + rating + distance, quality label, and price. Never shows any
 * commission (contract: fee is payout-only, never surfaced to the customer).
 */
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';
import { Card } from './Card';
import { Text } from './Text';
import { Rating } from './Rating';
import { QualityLabel } from './QualityLabel';
import { Button } from './Button';
import { formatMoney, formatKm, formatReadyBy } from '../utils/format';
import type { ReplyDoc } from '../api/types';

interface Props {
  reply: ReplyDoc;
  fairPrice?: boolean; // within the price band → show a "fair price" hint
  onSelect?: () => void;
  onViewShop?: () => void;
}

export function OfferCard({ reply, fairPrice, onSelect, onViewShop }: Props) {
  const t = useTheme();
  const arrange = reply.type === 'can_arrange';

  return (
    <Card
      style={
        arrange
          ? { borderColor: t.colors.warning, backgroundColor: t.colors.warningSoft }
          : undefined
      }>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: t.spacing.sm }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="h3" onPress={onViewShop}>
            {reply.shopName}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
            <Rating value={reply.shopRating} size={13} />
            <Text variant="caption" color="textFaint">
              {formatKm(reply.shopDistanceKm)} away
            </Text>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Text variant="h2">{formatMoney(reply.price)}</Text>
          {fairPrice ? (
            <Text variant="caption" color="success">
              Fair price ✓
            </Text>
          ) : null}
        </View>
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.spacing.sm,
          marginTop: t.spacing.md,
        }}>
        {reply.qualityLabel ? <QualityLabel label={reply.qualityLabel} /> : null}
        {arrange ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: t.colors.surface,
              paddingHorizontal: t.spacing.sm,
              paddingVertical: 2,
              borderRadius: t.radius.sm,
            }}>
            <Text variant="caption" color="warning">
              🕑 {formatReadyBy(reply.readyBy) || 'Can arrange'}
            </Text>
          </View>
        ) : null}
      </View>

      {reply.note ? (
        <Text variant="body" color="textMuted" style={{ marginTop: t.spacing.sm }}>
          {reply.note}
        </Text>
      ) : null}

      {onSelect ? (
        <View style={{ marginTop: t.spacing.md }}>
          <Button
            label={arrange ? 'Choose & pay to reserve' : 'Choose & pay'}
            onPress={onSelect}
            variant={arrange ? 'secondary' : 'primary'}
            size="md"
          />
        </View>
      ) : null}
    </Card>
  );
}
