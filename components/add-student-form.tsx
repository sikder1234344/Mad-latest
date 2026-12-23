// components/add-student-form.tsx

import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useScan } from "../context/scan-context";
import { useStudents } from "../context/students-context";
import { api } from "../services/api";
import { showAlert } from "../services/alert";
import { Student } from "../data/students";
import FormField from "./form-field";
import LocationField, { LocationValue } from "./location-field";
import PhotoCapture from "./photo-capture";

// Shape of the form's own state — note skillsText is a single
// string here; it gets split into an array only on submit.
interface FormData {
    name: string;
    studentId: string;
    department: string;
    bio: string;
    skillsText: string;
}

interface FormErrors {
    name?: string;
    studentId?: string;
    department?: string;
    bio?: string;
}

// Validation logic — pure function, easy to test and reason about
function validateForm(data: FormData): FormErrors {
    const newErrors: FormErrors = {};

    // Required field checks
    if (data.name.trim().length === 0) {
        newErrors.name = "Name is required.";
    } else if (data.name.trim().length < 3) {
        newErrors.name = "Name must be at least 3 characters.";
    }

    // Student ID format: NN-NNNNN-N (e.g. 22-12345-1)
    const idPattern = /^\d{2}-\d{5}-\d$/;
    if (data.studentId.trim().length === 0) {
        newErrors.studentId = "Student ID is required.";
    } else if (!idPattern.test(data.studentId.trim())) {
        newErrors.studentId = "Format must be NN-NNNNN-N (e.g. 22-12345-1).";
    }

    if (data.department.trim().length === 0) {
        newErrors.department = "Department is required.";
    }

    if (data.bio.trim().length === 0) {
        newErrors.bio = "Bio is required.";
    } else if (data.bio.trim().length < 10) {
        newErrors.bio = "Bio must be at least 10 characters.";
    }

    // Skills field is optional — no validation rule

    return newErrors;
}

export default function AddStudentForm() {
    // Week 5: the form dispatches to the global context directly
    const { dispatch } = useStudents();

    // Combined state — all 5 text fields live together
    const [formData, setFormData] = useState<FormData>({
        name: "",
        studentId: "",
        department: "",
        bio: "",
        skillsText: "",
    });

    const [photo, setPhoto] = useState<string | null>(null);
    const [location, setLocation] = useState<LocationValue | null>(null);

    // Separate state — unrelated to form field values
    const [errors, setErrors] = useState<FormErrors>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Tracks which fields have been touched (blurred) by the user
    const [touched, setTouched] = useState<Record<string, boolean>>({});

    // Tracks whether the user has attempted to submit the form
    const [submitAttempted, setSubmitAttempted] = useState(false);

    // Boolean flag used purely to trigger the submit effect below
    const [submitTrigger, setSubmitTrigger] = useState(false);

    // Generic field updater — one function handles all 5 fields
    const updateField = (field: keyof FormData, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const markTouched = (field: keyof FormData) => {
        setTouched((prev) => ({ ...prev, [field]: true }));
    };

    // Fill the Student ID when the scanner hands back a value
    const { scannedId, setScannedId } = useScan();
    useEffect(() => {
        if (!scannedId) return;
        updateField("studentId", scannedId);
        markTouched("studentId");
        setScannedId(null);
    }, [scannedId, setScannedId]);

    // A field's error is only visible if the user has touched that
    // field, OR has attempted to submit the form.
    const getFieldError = (field: keyof FormErrors) => {
        return touched[field] || submitAttempted ? errors[field] : undefined;
    };

    // Re-validate automatically whenever any field changes.
    // The dependency array [formData] means: run this effect
    // again whenever formData is a new object (i.e. on every keystroke).
    useEffect(() => {
        const newErrors = validateForm(formData);
        setErrors(newErrors);
    }, [formData]);

    // Derived value — not state, computed fresh every render
    const isFormValid = Object.keys(errors).length === 0 && formData.name.length > 0 && formData.studentId.length > 0;

    const handleSubmitPress = () => {
        // Mark every field touched so any remaining errors show
        setTouched((prev) => ({
            ...prev,
            name: true,
            studentId: true,
            department: true,
            bio: true,
        }));
        setSubmitAttempted(true);

        if (isFormValid) {
            setIsSubmitting(true);
            setSubmitTrigger(true);
        }
    };

    // Submit effect
    // POSTs the new student to the server, then dispatches the
    // student the server sends back (it has the server-assigned id).
    useEffect(() => {
        if (!submitTrigger) return;

        let cancelled = false; // set by the cleanup if the screen unmounts

        api.post<Student>("/students", {
            name: formData.name.trim(),
            studentId: formData.studentId.trim(),
            department: formData.department.trim(),
            bio: formData.bio.trim(),
            skills: formData.skillsText
                .split(",")
                .map((s) => s.trim())
                .filter((s) => s.length > 0),
            avatarUrl: photo ?? undefined, // undefined: the server picks a default avatar
            location: location?.label,
            latitude: location?.latitude,
            longitude: location?.longitude,
        })
            .then(({ data }) => {
                if (cancelled) return;
                // data is the student the server created, including its id
                dispatch({ type: "ADD_STUDENT", payload: data });
                router.back();
            })
            .catch(() => {
                if (!cancelled) showAlert("Error", "Could not save student. Is the server running?");
            })
            .finally(() => {
                if (cancelled) return;
                setIsSubmitting(false);
                setSubmitTrigger(false);
            });

        // Cleanup: ignore the response if the user navigates away first
        return () => {
            cancelled = true;
        };
    }, [submitTrigger]);

    return (
        <ScrollView style={styles.container}>
            <Text style={styles.heading}>Join the Directory</Text>
            <Text style={styles.subheading}>Fill in your details below to add yourself to StudentDirectory.</Text>

            <PhotoCapture value={photo} onChange={setPhoto} />

            <FormField
                label="Full Name"
                value={formData.name}
                onChangeText={(text) => updateField("name", text)}
                onBlur={() => markTouched("name")}
                placeholder="e.g. Ashraful Haque"
                error={getFieldError("name")}
            />

            <View style={styles.idRow}>
                <View style={styles.idField}>
                <FormField
                    label="Student ID"
                    value={formData.studentId}
                    onChangeText={(text) => updateField("studentId", text)}
                    onBlur={() => markTouched("studentId")}
                    placeholder="e.g. 22-12345-1"
                    autoCapitalize="none"
                    error={getFieldError("studentId")}
                />
                </View>
                <Pressable style={styles.scanButton} onPress={() => router.push("/scan-id")}>
                    <Text style={styles.buttonText}>Scan ID</Text>
                </Pressable>
            </View>

            <FormField
                label="Department"
                value={formData.department}
                onChangeText={(text) => updateField("department", text)}
                onBlur={() => markTouched("department")}
                placeholder="e.g. Computer Science"
                error={getFieldError("department")}
            />

            <LocationField value={location?.label ?? ""} onChange={setLocation} />

            <FormField
                label="Bio"
                value={formData.bio}
                onChangeText={(text) => updateField("bio", text)}
                onBlur={() => markTouched("bio")}
                placeholder="A short sentence about yourself..."
                multiline
                error={getFieldError("bio")}
            />

            <FormField
                label="Skills (comma-separated)"
                value={formData.skillsText}
                onChangeText={(text) => updateField("skillsText", text)}
                onBlur={() => markTouched("skillsText")}
                placeholder="e.g. React Native, TypeScript, Figma"
                autoCapitalize="none"
            />

            <Pressable style={[styles.button, !isFormValid && styles.buttonDisabled]} onPress={handleSubmitPress} disabled={!isFormValid || isSubmitting}>
                {isSubmitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Join Directory</Text>}
            </Pressable>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#FFFFFF", padding: 20 },
    heading: { fontSize: 20, fontWeight: "800", color: "#0D1F4E", marginBottom: 4 },
    subheading: { fontSize: 13, color: "#64748B", marginBottom: 24, lineHeight: 19 },
    button: {
        backgroundColor: "#0D9488",
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: "center",
        marginTop: 8,
        marginBottom: 32,
    },
    idRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
    idField: { flex: 1 },
    scanButton: { backgroundColor: "#0D9488", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, marginTop: 23 },
    buttonDisabled: {
        backgroundColor: "#CBD5E1",
    },
    buttonText: {
        color: "#FFFFFF",
        fontSize: 15,
        fontWeight: "700",
    },
});
