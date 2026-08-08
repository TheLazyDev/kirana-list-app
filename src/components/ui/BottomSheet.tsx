import React, { useEffect, useCallback } from 'react';
import {
  View, Modal, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle,
  withSpring, withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { StyleSheet } from 'react-native-unistyles';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  snapTo?: '50%' | '75%' | '90%';
}

export function BottomSheet({
  visible,
  onClose,
  children,
  snapTo = '75%',
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(600);
  const opacity = useSharedValue(0);

  const open = useCallback(() => {
    opacity.value = withTiming(1, { duration: 200 });
    translateY.value = withSpring(0, { damping: 20, stiffness: 200 });
  }, [opacity, translateY]);

  const close = useCallback(() => {
    opacity.value = withTiming(0, { duration: 180 });
    translateY.value = withTiming(600, { duration: 220 }, () => {
      scheduleOnRN(onClose);
    });
  }, [opacity, translateY, onClose]);

  useEffect(() => {
    if (visible) open();

    // return () => {
    //   close();
    //   // Cleanup if needed
    // };
  }, [visible, open]);

  const animatedSheet = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const animatedOverlay = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const heightMap: Record<string, `${number}%`> = {
    '50%': '50%',
    '75%': '75%',
    '90%': '90%',
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={close}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, justifyContent: 'flex-end' }}
      >
        <Animated.View style={[stylesheet.overlay, animatedOverlay]}>
          <TouchableOpacity style={{ flex: 1 }} onPress={close} />
        </Animated.View>

        <Animated.View
          style={[
            stylesheet.sheet,
            { maxHeight: heightMap[snapTo], paddingBottom: insets.bottom + 16 },
            animatedSheet,
          ]}
        >
          <View style={stylesheet.handle} />
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const stylesheet = StyleSheet.create((theme) => ({
  overlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius['2xl'],
    borderTopRightRadius: theme.radius['2xl'],
    paddingHorizontal: theme.spacing.base,
    paddingTop: theme.spacing.sm,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.borderStrong,
    alignSelf: 'center',
    marginBottom: theme.spacing.md,
  },
}));
