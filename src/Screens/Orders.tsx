import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenHeader from '../components/ScreenHeader';
import type { MainTabParamList } from '../Navigation/types';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';
import { screenStyles, SCREEN_HORIZONTAL_PADDING } from '../theme/screenStyles';
import { typography } from '../theme/typography';

type Navigation = BottomTabNavigationProp<MainTabParamList, 'Orders'>;

const PLACEHOLDER_ORDERS = [
  {
    id: '1',
    title: 'Thin-Line Lid (75 mm)',
    status: 'Processing',
    date: 'Today',
    total: '$14.00',
  },
] as const;

const Orders = () => {
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const hasOrders = PLACEHOLDER_ORDERS.length > 0;

  return (
    <View style={screenStyles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + ms(8),
            paddingBottom: insets.bottom + ms(24),
          },
        ]}
      >
        <ScreenHeader title="Orders" style={styles.header} />

        {hasOrders ? (
          <View style={styles.list}>
            {PLACEHOLDER_ORDERS.map(order => (
              <View key={order.id} style={screenStyles.card}>
                <View style={styles.orderRow}>
                  <View style={styles.orderMain}>
                    <Text style={styles.orderTitle}>{order.title}</Text>
                    <Text style={styles.orderMeta}>
                      {order.date} · {order.status}
                    </Text>
                  </View>
                  <Text style={styles.orderTotal}>{order.total}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={[screenStyles.card, screenStyles.emptyBlock]}>
            <Text style={screenStyles.emptyTitle}>No orders yet</Text>
            <Text style={screenStyles.emptySubtitle}>
              Scan a lid, find your size, and reorder from Shop. Your order
              history will appear here.
            </Text>
            <TouchableOpacity
              style={[screenStyles.primaryButton, styles.cta]}
              onPress={() => navigation.navigate('Shop')}
              activeOpacity={0.85}
            >
              <Text style={screenStyles.primaryButtonText}>Browse shop</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

export default Orders;

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    flexGrow: 1,
  },
  header: {
    paddingHorizontal: 0,
  },
  list: {
    gap: ms(12),
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: ms(12),
  },
  orderMain: {
    flex: 1,
  },
  orderTitle: {
    ...typography.cardTitle,
    fontSize: ms(17),
    marginBottom: ms(4),
  },
  orderMeta: {
    ...typography.cardBody,
    fontSize: ms(14),
  },
  orderTotal: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: colors.primaryDark,
  },
  cta: {
    marginTop: ms(20),
    minWidth: ms(200),
  },
});
