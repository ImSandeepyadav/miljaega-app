/**
 * RequestCard — a customer's own request in a list (A2 recent, A11 orders feed).
 * Shows item + vehicle, status, live reply count, and time.
 */
import React from 'react';
import { View } from 'react-native';
import { useTheme, type AppColors } from '../theme';
import { Card } from './Card';
import { Text } from './Text';
import { Row } from './Layout';
import { formatVehicle, timeAgo } from '../utils/format';
import type { RequestDoc, RequestStatus } from '../api/types';

const STATUS: Record<RequestStatus, { label: string; tone: keyof AppColors }> = {
  open: { label: 'Open', tone: 'brand' },
  fulfilled: { label: 'Fulfilled', tone: 'success' },
  expired: { label: 'Expired', tone: 'textFaint' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
};

export function RequestCard({ request, onPress }: { request: RequestDoc; onPress?: () => void }) {
  const t = useTheme();
  const st = STATUS[request.status];
  return (
    <Card onPress={onPress}>
      <Row spread>
        <Text variant="h3" style={{ flex: 1 }} numberOfLines={1}>
          {request.item}
        </Text>
        <Text variant="label" color={st.tone}>
          {st.label}
        </Text>
      </Row>
      <Text variant="body" color="textMuted" style={{ marginTop: 2 }}>
        {formatVehicle(request.vehicle)}
      </Text>
      <Row spread style={{ marginTop: t.spacing.sm }}>
        <Text variant="caption" color="textFaint">
          {timeAgo(request.createdAt)}
        </Text>
        {request.status === 'open' ? (
          <View
            style={{
              backgroundColor: t.colors.brandSoft,
              borderRadius: t.radius.pill,
              paddingHorizontal: t.spacing.sm,
              paddingVertical: 2,
            }}>
            <Text variant="caption" color="brandDark">
              {request.replyCount} {request.replyCount === 1 ? 'reply' : 'replies'}
            </Text>
          </View>
        ) : null}
      </Row>
    </Card>
  );
}
