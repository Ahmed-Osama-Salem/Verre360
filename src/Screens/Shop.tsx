import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SvgBase, { Path as PathBase } from 'react-native-svg';
import HeaderIconButton from '../components/HeaderIconButton';
import ScreenHeader from '../components/ScreenHeader';
import { BellIcon, CartIcon } from '../components/icons/HeaderIcons';
import {
  filterShopProducts,
  formatPrice,
  getBrowseProducts,
  SHOP_CATEGORIES,
  type ShopCategoryId,
  type ShopProduct,
} from '../catalog/shopProducts';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';
import { screenStyles, SCREEN_HORIZONTAL_PADDING } from '../theme/screenStyles';

const Svg = SvgBase as unknown as React.ComponentType<any>;
const Path = PathBase as unknown as React.ComponentType<any>;

const GRID_GAP = ms(14);

const Shop = () => {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ShopCategoryId>('all');
  const [wishlist, setWishlist] = useState<Set<string>>(() => new Set());

  const products = useMemo(
    () => filterShopProducts(getBrowseProducts(), category, query),
    [category, query],
  );

  const toggleWishlist = (id: string) => {
    setWishlist(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <ScreenHeader
        title="Shop"
        style={styles.screenHeader}
        right={
          <>
            <HeaderIconButton accessibilityLabel="Notifications">
              <BellIcon />
            </HeaderIconButton>
            <HeaderIconButton accessibilityLabel="Cart">
              <CartIcon />
            </HeaderIconButton>
          </>
        }
      />

      <View style={styles.scanBanner}>
        <Text style={styles.scanBannerTitle}>Need a replacement lid?</Text>
        <Text style={styles.scanBannerText}>
          Scan your jar lid first — we’ll match the fit, then you design it.
        </Text>
      </View>

      <View style={styles.searchBar}>
        <SearchIcon />
        <TextInput
          style={styles.searchInput}
          placeholder="Find sustainable glassware…"
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel="Search products"
        />
      </View>

      <FlatList
        horizontal
        data={SHOP_CATEGORIES}
        keyExtractor={item => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
        renderItem={({ item }) => {
          const selected = category === item.id;
          return (
            <Pressable
              onPress={() => setCategory(item.id)}
              style={[styles.chip, selected && styles.chipSelected]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {item.label}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );

  return (
    <View style={screenStyles.screen}>
      <FlatList
        data={products}
        keyExtractor={item => item.id}
        numColumns={2}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No products found</Text>
            <Text style={styles.emptySubtitle}>
              Try another category or search term.
            </Text>
          </View>
        }
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: insets.top + ms(8),
            paddingBottom: insets.bottom + ms(24),
          },
        ]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            saved={wishlist.has(item.id)}
            onToggleWishlist={() => toggleWishlist(item.id)}
          />
        )}
      />
    </View>
  );
};

type ProductCardProps = {
  product: ShopProduct;
  saved: boolean;
  onToggleWishlist: () => void;
};

const ProductCard = ({ product, saved, onToggleWishlist }: ProductCardProps) => (
  <View style={styles.card}>
    <View style={styles.imageWrap}>
      <Image source={product.image} style={styles.image} resizeMode="cover" />
      {product.eco ? (
        <View style={styles.ecoBadge}>
          <Text style={styles.ecoBadgeText}>ECO</Text>
        </View>
      ) : null}
      <Pressable
        style={styles.wishlistButton}
        onPress={onToggleWishlist}
        accessibilityLabel={saved ? 'Remove from wishlist' : 'Add to wishlist'}
      >
        <HeartIcon filled={saved} />
      </Pressable>
    </View>
    <Text style={styles.productName} numberOfLines={2}>
      {product.name}
    </Text>
    <Text style={styles.productPrice}>{formatPrice(product.price)}</Text>
  </View>
);

function SearchIcon() {
  return (
    <Svg width={ms(18)} height={ms(18)} viewBox="0 0 24 24" fill="none">
      <Path
        d="M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z"
        stroke={colors.textMuted}
        strokeWidth={1.8}
      />
      <Path
        d="M16 16l5 5"
        stroke={colors.textMuted}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <Svg width={ms(16)} height={ms(16)} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 20.5s-7-4.35-7-9.5a4 4 0 0 1 7-2.4 4 4 0 0 1 7 2.4c0 5.15-7 9.5-7 9.5Z"
        stroke={filled ? colors.error : colors.textSecondary}
        fill={filled ? colors.error : 'transparent'}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export default Shop;

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    flexGrow: 1,
  },
  headerBlock: {
    marginBottom: ms(4),
  },
  screenHeader: {
    paddingHorizontal: 0,
  },
  scanBanner: {
    backgroundColor: colors.primaryMuted,
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: colors.primaryLight,
    padding: ms(14),
    marginBottom: ms(16),
    gap: ms(4),
  },
  scanBannerTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.primaryDark,
  },
  scanBannerText: {
    fontFamily: fonts.regular,
    fontSize: ms(13),
    lineHeight: ms(18),
    color: colors.textSecondary,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: ms(28),
    paddingHorizontal: ms(16),
    paddingVertical: ms(12),
    gap: ms(10),
    marginBottom: ms(16),
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: ms(15),
    color: colors.text,
    padding: 0,
  },
  chipsRow: {
    gap: ms(10),
    paddingBottom: ms(4),
  },
  chip: {
    paddingVertical: ms(10),
    paddingHorizontal: ms(20),
    borderRadius: ms(24),
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontFamily: fonts.medium,
    fontSize: ms(14),
    color: colors.text,
  },
  chipTextSelected: {
    color: colors.white,
  },
  columnWrapper: {
    gap: GRID_GAP,
    marginBottom: GRID_GAP,
  },
  card: {
    flex: 1,
  },
  imageWrap: {
    aspectRatio: 1,
    borderRadius: ms(14),
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    marginBottom: ms(10),
  },
  image: {
    width: '100%',
    height: '100%',
  },
  ecoBadge: {
    position: 'absolute',
    left: ms(10),
    bottom: ms(10),
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    paddingVertical: ms(4),
    paddingHorizontal: ms(8),
    borderRadius: ms(6),
  },
  ecoBadgeText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(10),
    color: colors.primaryDark,
    letterSpacing: 0.6,
  },
  wishlistButton: {
    position: 'absolute',
    top: ms(10),
    right: ms(10),
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: ms(2) },
    shadowOpacity: 0.08,
    shadowRadius: ms(4),
    elevation: 2,
  },
  productName: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: colors.text,
    lineHeight: ms(21),
    marginBottom: ms(2),
  },
  productPrice: {
    fontFamily: fonts.regular,
    fontSize: ms(14),
    color: colors.textSecondary,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: ms(48),
    paddingHorizontal: ms(24),
  },
  emptyTitle: screenStyles.emptyTitle,
  emptySubtitle: screenStyles.emptySubtitle,
});
