/**
 * OrderCard — one order in the orders list (A11) / order detail links.
 */
import React from 'react';
import { Card } from './Card';
import { Text } from './Text';
import { Row } from './Layout';
import { StatusPill } from './OrderStatus';
import { formatMoney, formatVehicle, timeAgo } from '../utils/format';
import { useTheme } from '../theme';
import type { OrderDoc } from '../api/types';

export function OrderCard({ order, onPress }: { order: OrderDoc; onPress?: () => void }) {
  const t = useTheme();
  return (
    <Card onPress={onPress}>
      <Row spread>
        <Text variant="h3" style={{ flex: 1 }} numberOfLines={1}>
          {order.item}
        </Text>
        <Text variant="h3" color="brand">
          {formatMoney(order.amount)}
        </Text>
      </Row>
      <Text variant="body" color="textMuted" style={{ marginTop: 2 }}>
        {formatVehicle(order.vehicle)} · {order.shopName}
      </Text>
      <Row spread style={{ marginTop: t.spacing.sm }}>
        <StatusPill status={order.status} />
        <Text variant="caption" color="textFaint">
          {timeAgo(order.createdAt)}
        </Text>
      </Row>
    </Card>
  );
}
