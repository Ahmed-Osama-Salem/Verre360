import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import React from 'react';
import { fonts } from '../../theme/fonts';
import { colors } from '../../theme/colors';

type AssistantButtonProps = {
  onPress: () => void;
};

const AssistantButton = ({ onPress }: AssistantButtonProps) => {
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.button} onPress={onPress}>
        <Text style={styles.buttonText}>Verre Assistant</Text>
      </TouchableOpacity>
    </View>
  );
};

export default AssistantButton;

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: '50%',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
  },
  button: {
    backgroundColor: colors.primary,
    width: 130,
    height: 40,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  buttonText: {
    color: 'white',
    fontSize: 14,
    fontFamily: fonts.medium,
  },
});
