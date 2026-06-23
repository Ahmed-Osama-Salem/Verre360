import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  type LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import type { ScanContourDebug } from '../vision/circleAnalyzer';
import {
  areDimensionsSwapped,
  uniformDisplayScaleFactor,
} from '../vision/syncOverlayToSavedImage';
import { logOverlayRender } from '../vision/scanOverlayDiagnostics';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

export type ScanLidOverlayProps = {
  imageUri: string;
  overlay: ScanContourDebug;
  variant?: 'customer' | 'debug';
};

type LayoutSize = { width: number; height: number };

function computeContainLayout(
  container: LayoutSize,
  imageWidth: number,
  imageHeight: number,
): {
  scale: number;
  offsetX: number;
  offsetY: number;
  drawW: number;
  drawH: number;
} {
  if (container.width <= 0 || container.height <= 0) {
    return { scale: 1, offsetX: 0, offsetY: 0, drawW: 0, drawH: 0 };
  }
  const scale = Math.min(
    container.width / imageWidth,
    container.height / imageHeight,
  );
  const drawW = imageWidth * scale;
  const drawH = imageHeight * scale;
  const offsetX = (container.width - drawW) / 2;
  const offsetY = (container.height - drawH) / 2;
  return { scale, offsetX, offsetY, drawW, drawH };
}

const ScanLidOverlay = ({
  imageUri,
  overlay,
  variant = 'customer',
}: ScanLidOverlayProps) => {
  const { imageWidth, imageHeight, chosen } = overlay;
  const [layout, setLayout] = useState<LayoutSize>({ width: 0, height: 0 });
  const [fileSize, setFileSize] = useState<LayoutSize | null>(null);

  useEffect(() => {
    let cancelled = false;
    Image.getSize(
      imageUri,
      (width, height) => {
        if (!cancelled) {
          setFileSize({ width, height });
        }
      },
      () => {
        if (!cancelled) {
          setFileSize(null);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [imageUri]);

  const fileDimsSwapped =
    fileSize != null &&
    areDimensionsSwapped(
      fileSize.width,
      fileSize.height,
      imageWidth,
      imageHeight,
    );

  const fileScale =
    fileSize != null && !fileDimsSwapped
      ? uniformDisplayScaleFactor(
          fileSize.width,
          fileSize.height,
          imageWidth,
          imageHeight,
        )
      : null;

  const fileMetaMismatch =
    fileSize != null && !fileDimsSwapped && fileScale == null;

  // Overlay coords are in logical display grid (imageWidth×imageHeight).
  // RN Image scales a 3× Retina JPEG into the same frame — do not multiply coords.
  const coordScaleX = 1;
  const coordScaleY = 1;

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setLayout(prev =>
      prev.width === width && prev.height === height ? prev : { width, height },
    );
  }, []);

  const contain = useMemo(
    () => computeContainLayout(layout, imageWidth, imageHeight),
    [layout, imageWidth, imageHeight],
  );

  const toScreen = useCallback(
    (displayX: number, displayY: number) => ({
      x: contain.offsetX + displayX * coordScaleX * contain.scale,
      y: contain.offsetY + displayY * coordScaleY * contain.scale,
    }),
    [
      contain.offsetX,
      contain.offsetY,
      contain.scale,
      coordScaleX,
      coordScaleY,
    ],
  );

  const circleCenter = toScreen(chosen.cx, chosen.cy);
  const circleR =
    chosen.radius * Math.min(coordScaleX, coordScaleY) * contain.scale;
  const strokeWidth = Math.max(2, circleR * 0.06);

  useEffect(() => {
    if (!__DEV__ || layout.width <= 0 || fileSize == null) {
      return;
    }
    logOverlayRender({
      overlayGrid: { w: imageWidth, h: imageHeight },
      fileSize: { w: fileSize.width, h: fileSize.height },
      fileDimsSwapped,
      fileScale,
      coordScale: coordScaleX,
      contain,
      chosen: { cx: chosen.cx, cy: chosen.cy, radius: chosen.radius },
      screen: { x: circleCenter.x, y: circleCenter.y, r: circleR },
      orientation: overlay.orientation,
    });
  }, [
    layout.width,
    fileSize,
    fileDimsSwapped,
    fileScale,
    coordScaleX,
    contain,
    chosen.cx,
    chosen.cy,
    chosen.radius,
    circleCenter.x,
    circleCenter.y,
    circleR,
    imageWidth,
    imageHeight,
    overlay.orientation,
  ]);

  if (imageWidth <= 0 || imageHeight <= 0) {
    return null;
  }

  return (
    <View style={styles.wrap}>
      {variant === 'customer' ? (
        <Text style={styles.customerCaption}>We see your lid</Text>
      ) : (
        <>
          <Text style={styles.debugTitle}>Contour debug</Text>
          <Text style={styles.debugSubtitle}>
            Green = chosen contour · Gray = runner-up · Yellow = analysis ROI
          </Text>
        </>
      )}

      <View
        style={[styles.frame, { aspectRatio: imageWidth / imageHeight }]}
        onLayout={onLayout}
      >
        <Image
          source={{ uri: imageUri }}
          style={StyleSheet.absoluteFill}
          resizeMode="contain"
        />

        {layout.width > 0 && layout.height > 0 ? (
          <Svg
            width={layout.width}
            height={layout.height}
            style={StyleSheet.absoluteFill}
          >
            {variant === 'debug' ? (
              <>
                {(() => {
                  const roiOrigin = toScreen(overlay.roi.x, overlay.roi.y);
                  return (
                    <Rect
                      x={roiOrigin.x}
                      y={roiOrigin.y}
                      width={overlay.roi.width * coordScaleX * contain.scale}
                      height={overlay.roi.height * coordScaleY * contain.scale}
                      stroke="#F5C542"
                      strokeWidth={strokeWidth}
                      fill="transparent"
                    />
                  );
                })()}
                {overlay.runnerUp != null ? (
                  (() => {
                    const center = toScreen(
                      overlay.runnerUp.cx,
                      overlay.runnerUp.cy,
                    );
                    return (
                      <Circle
                        cx={center.x}
                        cy={center.y}
                        r={
                          overlay.runnerUp.radius *
                          Math.min(coordScaleX, coordScaleY) *
                          contain.scale
                        }
                        stroke="#9AA3A8"
                        strokeWidth={strokeWidth * 0.75}
                        fill="rgba(154, 163, 168, 0.12)"
                      />
                    );
                  })()
                ) : null}
              </>
            ) : null}

            <Circle
              cx={circleCenter.x}
              cy={circleCenter.y}
              r={circleR}
              stroke={colors.primaryDark}
              strokeWidth={strokeWidth}
              fill="rgba(47, 107, 79, 0.18)"
            />
          </Svg>
        ) : null}

        {variant === 'customer' ? (
          <View style={styles.detectedBadge}>
            <Text style={styles.detectedBadgeText}>Lid detected</Text>
          </View>
        ) : null}
      </View>

      {variant === 'debug' ? (
        <View style={styles.stats}>
          <Text
            style={[
              styles.statLine,
              fileMetaMismatch ? styles.statLineWarn : null,
            ]}
          >
            Chosen: {chosen.diameterPx.toFixed(1)} px · display {imageWidth}×
            {imageHeight}
            {fileSize != null
              ? ` (file ${fileSize.width}×${fileSize.height}${
                  fileDimsSwapped
                    ? ' · EXIF'
                    : fileScale != null && Math.abs(fileScale - 1) > 0.02
                      ? ` · ${fileScale.toFixed(2)}×`
                      : ''
                })`
              : ''}
            {fileMetaMismatch ? ' · MISMATCH' : ''}
          </Text>
          <Text style={styles.statLine}>
            Analysis {overlay.analysisWidth}×{overlay.analysisHeight} · orient{' '}
            {overlay.orientation}
            {overlay.captureOrientation != null &&
            overlay.captureOrientation !== overlay.orientation
              ? ` · capture ${overlay.captureOrientation}`
              : ''}
          </Text>
          <Text style={styles.statLine}>
            ROI ({overlay.roi.x.toFixed(0)}, {overlay.roi.y.toFixed(0)}) · circle
            ({chosen.cx.toFixed(0)}, {chosen.cy.toFixed(0)})
          </Text>
        </View>
      ) : null}
    </View>
  );
};

export default ScanLidOverlay;

const styles = StyleSheet.create({
  wrap: {
    gap: ms(8),
  },
  customerCaption: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.primaryDark,
  },
  debugTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.primaryDark,
  },
  debugSubtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(12),
    lineHeight: ms(17),
    color: colors.textSecondary,
  },
  frame: {
    width: '100%',
    borderRadius: ms(16),
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detectedBadge: {
    position: 'absolute',
    bottom: ms(10),
    left: ms(10),
    backgroundColor: colors.primaryDark,
    paddingVertical: ms(5),
    paddingHorizontal: ms(10),
    borderRadius: ms(50),
  },
  detectedBadgeText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(11),
    color: colors.white,
    letterSpacing: 0.2,
  },
  stats: {
    gap: ms(4),
    padding: ms(12),
    borderRadius: ms(12),
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  statLine: {
    fontFamily: fonts.regular,
    fontSize: ms(12),
    lineHeight: ms(17),
    color: colors.textSecondary,
  },
  statLineWarn: {
    color: colors.error,
    fontFamily: fonts.semiBold,
  },
});
