import { darkColors, lightColors } from '@/constants/colors';
import { useColorScheme } from '@/hooks/use-color-scheme';
import React from 'react';
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export interface AlertButton {
    text: string;
    style?: 'default' | 'cancel' | 'destructive';
    onPress?: () => void;
}

export interface ThemedAlertProps {
    visible: boolean;
    title: string;
    message?: string;
    buttons?: AlertButton[];
    onDismiss?: () => void;
}

export default function ThemedAlert({ visible, title, message, buttons = [], onDismiss }: ThemedAlertProps) {
    const scheme = useColorScheme();
    const colors = scheme === 'dark' ? darkColors : lightColors;

    // Default to a single "OK" button if none provided
    const activeButtons = buttons.length > 0 ? buttons : [{ text: 'OK', style: 'default', onPress: onDismiss }];

    return (
        <Modal
            transparent
            visible={visible}
            animationType="fade"
            onRequestClose={onDismiss}
        >
            <View style={styles.overlay}>
                <View style={[styles.alertBox, { backgroundColor: colors.card }]}>
                    <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
                    {message && <Text style={[styles.message, { color: colors.text + 'cc' }]}>{message}</Text>}

                    <View style={styles.buttonContainer}>
                        {activeButtons.map((btn, index) => (
                            <TouchableOpacity
                                key={index}
                                style={[
                                    styles.button,
                                    index > 0 && { marginLeft: 10, borderLeftWidth: 1, borderLeftColor: colors.border }
                                ]}
                                onPress={() => {
                                    if (onDismiss) onDismiss(); // Always close locally
                                    if (btn.onPress) {
                                        // Give a slight delay to allow modal to close smoothly or just fire
                                        btn.onPress();
                                    }
                                }}
                            >
                                <Text style={[
                                    styles.buttonText,
                                    { color: colors.primary },
                                    btn.style === 'destructive' && { color: '#EF4444' },
                                    btn.style === 'cancel' && { color: colors.text }
                                ]}>
                                    {btn.text}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    alertBox: {
        width: '100%',
        maxWidth: 320,
        borderRadius: 16,
        paddingTop: 24,
        paddingHorizontal: 24,
        paddingBottom: 16,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 4,
            },
            android: {
                elevation: 5,
            },
        }),
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 8,
        textAlign: 'center',
    },
    message: {
        fontSize: 14,
        marginBottom: 24,
        textAlign: 'center',
        lineHeight: 20,
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginTop: 8,
        borderTopWidth: 1,
        borderTopColor: 'rgba(0,0,0,0.05)',
    },
    button: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 4,
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
    }
});
