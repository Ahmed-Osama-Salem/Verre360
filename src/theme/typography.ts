import { TextStyle } from 'react-native';
import { fonts } from './fonts';
import { ms } from './scale';

export const typography = {
  brand: {
    fontFamily: fonts.semiBold,
    fontSize: ms(18),
    color: '#222',
  } satisfies TextStyle,
  heroTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(34),
    lineHeight: ms(40),
    color: '#222',
    textAlign: 'center',
  } satisfies TextStyle,
  heroSubtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(16),
    lineHeight: ms(24),
    color: '#666',
    textAlign: 'center',
  } satisfies TextStyle,
  sectionTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(24),
    color: '#222',
  } satisfies TextStyle,
  sectionSubtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    lineHeight: ms(22),
    color: '#666',
  } satisfies TextStyle,
  stepTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(17),
    color: '#222',
  } satisfies TextStyle,
  stepBody: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    lineHeight: ms(22),
    color: '#666',
  } satisfies TextStyle,
  button: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: '#fff',
  } satisfies TextStyle,
  buttonOutline: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: '#7A9E87',
  } satisfies TextStyle,
  caption: {
    fontFamily: fonts.medium,
    fontSize: ms(12),
    color: '#fff',
  } satisfies TextStyle,
  cardTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(18),
    color: '#222',
  } satisfies TextStyle,
  cardBody: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    lineHeight: ms(22),
    color: '#666',
  } satisfies TextStyle,
  tabLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(11),
  } satisfies TextStyle,
} as const;
