// context/scan-context.tsx — carries a scanned ID from the scanner back to the form

import React, { createContext, useContext, useState } from "react";

interface ScanContextValue {
    scannedId: string | null;
    setScannedId: (id: string | null) => void;
}

const ScanContext = createContext<ScanContextValue | null>(null);

export function ScanProvider({ children }: { children: React.ReactNode }) {
    const [scannedId, setScannedId] = useState<string | null>(null);
    return <ScanContext.Provider value={{ scannedId, setScannedId }}>{children}</ScanContext.Provider>;
}

export function useScan(): ScanContextValue {
    const ctx = useContext(ScanContext);
    if (!ctx) throw new Error("useScan must be used inside a ScanProvider");
    return ctx;
}
