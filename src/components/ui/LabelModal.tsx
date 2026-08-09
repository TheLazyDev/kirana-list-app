import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, TextInput, Modal } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Button } from '@/components/ui/Button';

export function LabelModal({
  visible,
  mode,
  initialLabel,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  mode: 'create' | 'rename';
  initialLabel?: string;
  onConfirm: (label: string) => void;
  onCancel: () => void;
}) {
  const { theme } = useUnistyles();
  const [label, setLabel] = useState(initialLabel ?? '');

  // Sync input when modal opens or initialLabel changes
  useEffect(() => {
    if (visible) setLabel(initialLabel ?? '');
  }, [visible, initialLabel]);

  const isRename = mode === 'rename';

  const handleConfirm = () => {
    if (!label.trim()) {
      Alert.alert(
        'Label required',
        'Enter a label for this list, e.g. "Main House" or "Parents".'
      );
      return;
    }
    onConfirm(label.trim());
    setLabel('');
  };

  const handleCancel = () => {
    setLabel('');
    onCancel();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleCancel}>
      <View style={stylesheet.modalOverlay}>
        <View style={stylesheet.modalCard}>
          <Text style={stylesheet.modalTitle}>
            {isRename ? 'Rename label' : 'New list'}
          </Text>
          <Text style={stylesheet.modalDesc}>
            {isRename
              ? 'Change the label for this list. You can update it at any time.'
              : 'Give this list a label so you can tell it apart from other lists for the same store this month.'}
          </Text>
          <TextInput
            style={stylesheet.modalInput}
            placeholder='e.g. "Main House" or "Parents"'
            placeholderTextColor={theme.colors.textFaint}
            value={label}
            onChangeText={setLabel}
            autoFocus
            autoCapitalize="words"
            onSubmitEditing={handleConfirm}
          />
          <View style={stylesheet.modalActions}>
            <Button label="Cancel" onPress={handleCancel} variant="ghost" style={{ flex: 1 }} />
            <Button
              label={isRename ? 'Save' : 'Create'}
              onPress={handleConfirm}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const stylesheet = StyleSheet.create((theme) => ({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xl,
  },
  modalCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    gap: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  modalTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.textPrimary,
  },
  modalDesc: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
  modalInput: {
    height: 48,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    fontSize: theme.fontSize.base,
    color: theme.colors.textPrimary,
  },
  modalActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
}));
