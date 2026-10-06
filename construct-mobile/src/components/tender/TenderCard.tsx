import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { formatDistanceToNow } from 'date-fns';
import { MapPin, Camera } from 'lucide-react-native';
import { Link, useSegments } from 'expo-router';

interface TenderCardProps {
  id: string;
  title: string;
  categoryName: string;
  city: string | null;
  status: string;
  budgetMin: number | null;
  budgetMax: number | null;
  photoCount: number;
  createdAt: string;
  updatedAt: string;
}

export function TenderCard(props: TenderCardProps) {
  const { id, title, categoryName, city, status, budgetMin, budgetMax, photoCount, updatedAt } = props;
  const segments = useSegments();
  const role = segments[0] === '(contractor)' ? '(contractor)' : '(client)';

  const budgetDisplay = 
    budgetMin && budgetMax ? `₹${budgetMin.toLocaleString()} - ₹${budgetMax.toLocaleString()}`
    : budgetMin ? `From ₹${budgetMin.toLocaleString()}`
    : budgetMax ? `Up to ₹${budgetMax.toLocaleString()}`
    : 'No budget set';

  const href = status === 'draft' ? `/${role}/tenders/${id}/edit` : `/${role}/tenders/${id}`;

  return (
    <Link href={href as any} asChild>
      <TouchableOpacity className="bg-card border border-border p-4 rounded-xl mb-3 shadow-sm">
        <View className="flex-row justify-between items-start mb-2">
          <Text className="text-xs font-medium bg-muted text-muted-foreground px-2 py-1 rounded-md">
            {categoryName}
          </Text>
          <View className="bg-secondary px-2 py-1 rounded-md">
            <Text className="text-xs font-medium text-secondary-foreground uppercase">
              {status}
            </Text>
          </View>
        </View>

        <Text className="text-lg font-semibold text-card-foreground mb-1">
          {title || 'Untitled Draft'}
        </Text>

        <Text className="text-foreground font-medium mb-3">{budgetDisplay}</Text>

        <View className="flex-row gap-3">
          {city && (
            <View className="flex-row items-center gap-1">
              <MapPin size={14} color="#666" />
              <Text className="text-xs text-muted-foreground">{city}</Text>
            </View>
          )}
          {photoCount > 0 && (
            <View className="flex-row items-center gap-1">
              <Camera size={14} color="#666" />
              <Text className="text-xs text-muted-foreground">{photoCount}</Text>
            </View>
          )}
        </View>

        <Text className="text-xs text-muted-foreground mt-3">
          Updated {formatDistanceToNow(new Date(updatedAt), { addSuffix: true })}
        </Text>
      </TouchableOpacity>
    </Link>
  );
}
