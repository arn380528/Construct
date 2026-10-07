# Construct Mobile App Setup

## Running with Expo Go

For day-to-day development and testing, use Expo Go. Expo Go is available for free on both the App Store (iOS) and Google Play Store (Android).

1. Install the Expo Go app on your physical device.
2. Ensure your device is on the same Wi-Fi network as your development machine.
3. Start the development server from the `construct-mobile` directory:
   ```bash
   npx expo start
   ```
4. Open the Expo Go app and scan the QR code displayed in your terminal (for Android) or use the Camera app to scan the QR code (for iOS).

## Building a Standalone Android APK

To build a standalone `.apk` for direct sideloading on Android devices, without using Expo Go, you can use EAS Build's free tier. No Google Play Developer account is required for this step.

1. Ensure you have the EAS CLI installed and are logged in:
   ```bash
   npm install -g eas-cli
   eas login
   ```
2. Trigger the build using the preview profile (which is configured to generate an APK instead of an AAB):
   ```bash
   eas build --platform android --profile preview
   ```
3. Once the build finishes, EAS will provide a link to download the `.apk` file.
4. Download the `.apk` to your Android device and install it (ensure "Install from Unknown Sources" is enabled on your device).

## iOS Standalone Builds

**Note:** A standalone iOS build is **not** covered by this setup or plan. Building a standalone `.ipa` for iOS requires a paid Apple Developer account ($99/year) to generate the necessary certificates and provisioning profiles, even for ad-hoc sideloading. 

To test on iOS without a paid developer account, you must use the Expo Go method described above.
