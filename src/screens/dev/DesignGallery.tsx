/**
 * Design gallery — a living catalog of the Part-1 design system. Reachable from
 * customer Profile ("Design system"). Not a product screen; a dev reference.
 */
import React, { useState } from 'react';
import { View } from 'react-native';
import {
  Screen, Text, Button, Card, Chip, QualityLabel, TrustBadgeRow, TrustSeal,
  OfferCard, EscrowBar, StatusPill, OrderStepper, PickupCodeCard, Rating,
  EmptyState, Divider, SectionHeader, KeyValue,
} from '../../components';
import { useTheme } from '../../theme';
import type { ReplyDoc } from '../../api/types';

const sampleAvailable: ReplyDoc = {
  id: 'r1', shopId: 's1', shopName: 'Speed Moto Spares', shopRating: 4.7, shopDistanceKm: 0.8,
  type: 'available', price: 65000, qualityLabel: 'genuine', readyBy: 'today',
  note: 'In stock, genuine part.', createdAt: Date.now(),
};
const sampleArrange: ReplyDoc = {
  id: 'r2', shopId: 's2', shopName: 'Royal Bike Point', shopRating: 4.4, shopDistanceKm: 1.9,
  type: 'can_arrange', price: 55000, qualityLabel: 'aftermarket', readyBy: '2_days',
  note: 'Can arrange in 2 days.', createdAt: Date.now(),
};

export function DesignGalleryScreen() {
  const t = useTheme();
  const [rating, setRating] = useState(4);
  const [chip, setChip] = useState('genuine');

  return (
    <Screen scroll>
      <Text variant="display">Design system</Text>
      <Text variant="body" color="textMuted">
        MilJaega tokens + components (Part 1).
      </Text>

      <SectionHeader title="Typography" />
      <Card>
        <Text variant="display">Display</Text>
        <Text variant="h1">Heading 1</Text>
        <Text variant="h2">Heading 2</Text>
        <Text variant="h3">Heading 3</Text>
        <Text variant="bodyLg">Body large</Text>
        <Text variant="body">Body — Hanken Grotesque</Text>
        <Text variant="caption" color="textMuted">Caption muted</Text>
      </Card>

      <SectionHeader title="Buttons" />
      <View style={{ gap: t.spacing.sm }}>
        <Button label="Primary" onPress={() => {}} />
        <Button label="Secondary" onPress={() => {}} variant="secondary" />
        <Button label="Ghost" onPress={() => {}} variant="ghost" />
        <Button label="Danger" onPress={() => {}} variant="danger" />
        <Button label="Loading" onPress={() => {}} loading />
        <Button label="Disabled" onPress={() => {}} disabled />
      </View>

      <SectionHeader title="Chips & labels" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
        {['genuine', 'oem', 'aftermarket', 'any'].map(c => (
          <Chip key={c} label={c} selected={chip === c} onPress={() => setChip(c)} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
        <QualityLabel label="genuine" />
        <QualityLabel label="oem" />
        <QualityLabel label="aftermarket" />
        <QualityLabel label="local" />
      </View>
      <TrustBadgeRow badges={['verified', 'top_rated', 'genuine_parts']} />

      <SectionHeader title="Rating" />
      <Rating value={4.7} count={214} />
      <Rating value={rating} interactive onChange={setRating} size={28} />

      <SectionHeader title="Offer cards" />
      <OfferCard reply={sampleAvailable} fairPrice onSelect={() => {}} onViewShop={() => {}} />
      <OfferCard reply={sampleArrange} onSelect={() => {}} onViewShop={() => {}} />

      <SectionHeader title="Order status" />
      <EscrowBar state="held" />
      <StatusPill status="SOURCING" />
      <Card>
        <OrderStepper type="arrange" status="ARRIVED" />
      </Card>

      <SectionHeader title="Pickup code" />
      <PickupCodeCard code="4821" />

      <SectionHeader title="Trust seal" />
      <TrustSeal />
      <TrustSeal compact />

      <SectionHeader title="Key / value" />
      <Card>
        <KeyValue label="Item" value="Brake Pad" />
        <Divider />
        <KeyValue label="Total paid" value="₹650" />
      </Card>

      <SectionHeader title="Empty state" />
      <Card padded={false}>
        <EmptyState title="No replies yet" message="Shops nearby are looking." />
      </Card>

      <View style={{ height: t.spacing.xxl }} />
    </Screen>
  );
}
