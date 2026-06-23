import React, { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { colors } from '../../theme/colors';
import { ms } from '../../theme/scale';
import { fonts } from '../../theme/fonts';

type ImpactBadgesProps = {
  active: boolean;
};

const ImpactBadges = ({ active }: ImpactBadgesProps) => {
  const co2Y = useSharedValue(-16);
  const co2Opacity = useSharedValue(0);
  const loopY = useSharedValue(12);
  const loopOpacity = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      co2Y.value = -16;
      co2Opacity.value = 0;
      loopY.value = 12;
      loopOpacity.value = 0;
      return;
    }
    co2Y.value = withSpring(0, { damping: 14, stiffness: 120 });
    co2Opacity.value = withSpring(1);
    loopY.value = withDelay(120, withSpring(0, { damping: 14, stiffness: 120 }));
    loopOpacity.value = withDelay(120, withSpring(1));
  }, [active, co2Y, co2Opacity, loopY, loopOpacity]);

  const co2Style = useAnimatedStyle(() => ({
    opacity: co2Opacity.value,
    transform: [{ translateY: co2Y.value }],
  }));

  const loopStyle = useAnimatedStyle(() => ({
    opacity: loopOpacity.value,
    transform: [{ translateY: loopY.value }],
  }));

  return (
    <>
      <Animated.View style={[styles.badge, styles.badgeTop, co2Style]}>
        <Text style={styles.badgeIcon}>◎</Text>
        <Text style={styles.badgeText}>45–105 mm catalog</Text>
      </Animated.View>
      <Animated.View style={[styles.badge, styles.badgeBottom, loopStyle]}>
        <Text style={styles.badgeIcon}>📦</Text>
        <Text style={styles.badgeText}>Track in Orders</Text>
      </Animated.View>
    </>
  );
};

export default ImpactBadges;

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: ms(8),
    paddingHorizontal: ms(14),
    borderRadius: ms(24),
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: ms(2) },
    shadowOpacity: 0.08,
    shadowRadius: ms(6),
    elevation: 3,
  },
  badgeTop: {
    top: ms(-8),
  },
  badgeBottom: {
    bottom: ms(-12),
  },
  badgeIcon: {
    fontSize: ms(14),
  },
  badgeText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(13),
    color: '#222',
  },
});
