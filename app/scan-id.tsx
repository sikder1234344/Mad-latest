// app/scan-id.tsx — QR scanner for the Student ID

import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useScan } from "@/context/scan-context";

const ID_PATTERN = /^\d{2}-\d{5}-\d$/;

export default function ScanIdScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const { setScannedId } = useScan();
    const hasScanned = useRef(false); // the scan event fires many times per second

    // The user tapped Scan ID, so this is the moment of need: ask now
    useEffect(() => {
        if (permission?.status === "undetermined") requestPermission();
    }, [permission?.status, requestPermission]);

    const close = () => {
        if (router.canGoBack()) router.back();
        else router.replace("/(tabs)/add-student");
    };

    const handleScan = ({ data }: { data: string }) => {
        const id = data.trim();
        if (hasScanned.current || !ID_PATTERN.test(id)) return; // ignore other codes
        hasScanned.current = true;
        setScannedId(id);
        close();
    };

    if (!permission) return <View style={styles.screen} />;

    return (
        <View style={styles.screen}>
            {permission.granted ? (
                <>
                    <CameraView style={styles.camera} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={handleScan} />
                    <Text style={styles.text}>Point the camera at a Student ID QR code (NN-NNNNN-N).</Text>
                </>
            ) : (
                <>
                    <Text style={styles.text}>Camera access is needed to scan your Student ID. You can also go back and type it.</Text>
                    {permission.canAskAgain ? (
                        <Pressable style={styles.button} onPress={requestPermission}>
                            <Text style={styles.buttonText}>Allow Camera</Text>
                        </Pressable>
                    ) : Platform.OS !== "web" ? (
                        <Pressable style={styles.button} onPress={() => Linking.openSettings()}>
                            <Text style={styles.buttonText}>Open Settings</Text>
                        </Pressable>
                    ) : null}
                </>
            )}
            <Pressable style={styles.button} onPress={close}>
                <Text style={styles.buttonText}>Cancel</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: "#FFFFFF", padding: 20, justifyContent: "center", gap: 12 },
    camera: { flex: 1, borderRadius: 12, overflow: "hidden" },
    text: { textAlign: "center", color: "#0D1F4E", fontSize: 14 },
    button: { backgroundColor: "#0D9488", borderRadius: 10, paddingVertical: 12, alignItems: "center" },
    buttonText: { color: "#FFFFFF", fontWeight: "700" },
});
