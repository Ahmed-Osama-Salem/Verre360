import { StyleSheet } from 'react-native';
import { colors } from './colors';
import { fonts } from './fonts';
import { ms, s } from './scale';
import { typography } from './typography';

export const SCREEN_HORIZONTAL_PADDING = s(20);

export const screenStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    flexGrow: 1,
  },
  screenTitle: {
    fontFamily: fonts.bold,
    fontSize: ms(24),
    color: colors.primaryDark,
    letterSpacing: -0.5,
  },
  sectionEyebrow: {
    fontFamily: fonts.medium,
    fontSize: ms(12),
    color: colors.primaryDark,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: ms(8),
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: colors.surfaceMuted,
    padding: ms(18),
  },
  cardMuted: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  primaryButton: {
    backgroundColor: colors.primary,
    paddingVertical: ms(15),
    paddingHorizontal: ms(32),
    borderRadius: ms(50),
    alignItems: 'center',
  },
  primaryButtonText: typography.button,
  secondaryButton: {
    paddingVertical: ms(13),
    borderRadius: ms(50),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  secondaryButtonText: typography.buttonOutline,
  outlineButton: {
    alignSelf: 'flex-start',
    paddingVertical: ms(10),
    paddingHorizontal: ms(18),
    borderRadius: ms(50),
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  emptyBlock: {
    alignItems: 'center',
    paddingVertical: ms(40),
    paddingHorizontal: ms(20),
  },
  emptyTitle: {
    ...typography.sectionTitle,
    marginBottom: ms(8),
    textAlign: 'center',
  },
  emptySubtitle: {
    ...typography.sectionSubtitle,
    textAlign: 'center',
  },
});
