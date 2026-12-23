# Week 9 Practice Exercise: Output Tracing

**Q1.** The "ask" branch runs, because `granted` is false. The OS dialog appears, since the status is `undetermined`.

**Q2.** The user sees the "Camera permission needed" alert. `cameraOpen` does not change; it stays `false`. With Lab Task Feature 1, an Open Settings button also appears on a phone.

**Q3.** No. `canAskAgain` is `false`, so `requestPermission()` returns the denied result straight away, and the same alert is shown again.

**Q4.** Show an Open Settings button that calls `Linking.openSettings()`, so the user can switch the camera on there.
