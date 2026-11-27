/**
 * ReviewItem — one review on a shop profile (A6/A15). Stars + tags + text.
 */
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';
import { Rating } from './Rating';
import { Chip } from './Chip';
import { timeAgo } from '../utils/format';
import type { ReviewDoc } from '../api/types';

export function ReviewItem({ review }: { review: ReviewDoc }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.spacing.xs, paddingVertical: t.spacing.sm }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Rating value={review.rating} size={13} />
        <Text variant="caption" color="textFaint">
          {timeAgo(review.createdAt)}
        </Text>
      </View>
      {review.text ? <Text variant="body">{review.text}</Text> : null}
      {review.tags.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
          {review.tags.map(tag => (
            <Chip key={tag} label={tag} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
