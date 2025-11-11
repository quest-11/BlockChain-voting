# Biometric Authentication Guide

## Why Face Recognition Might Not Appear

WebAuthn (Web Authentication API) doesn't give applications direct control over which biometric method is used. The device and browser decide which authenticator to present based on:

1. **Device capabilities** - What biometric sensors are available
2. **User preferences** - Which biometric methods are set up and enabled
3. **Browser/OS settings** - System-level biometric authentication settings
4. **Security policies** - Device security configurations

### How It Works

When you click "Enroll Biometric" or "Authenticate & Vote":

1. The app requests biometric authentication using WebAuthn
2. The browser/OS checks available authenticators
3. The system presents the available authentication methods
4. The user chooses (or the system auto-selects) an authenticator
5. The user completes the authentication

**Important**: The system will use whatever biometric method is available and set up on your device. If face recognition is not available, it may use fingerprint, Touch ID, Windows Hello, or another platform authenticator.

## Ensuring Face Recognition is Used

### For iOS Devices (iPhone/iPad)

1. **Enable Face ID:**
   - Go to Settings > Face ID & Passcode
   - Ensure Face ID is set up and enabled
   - Make sure "Safari" (or your browser) has permission to use Face ID

2. **Browser Settings:**
   - Use Safari (recommended for iOS)
   - Ensure biometric authentication is enabled in Safari settings
   - Check that the website has permission to use Face ID

3. **During Enrollment:**
   - When prompted, choose Face ID if multiple options appear
   - Complete the Face ID scan when your device prompts you

### For Android Devices

1. **Enable Face Unlock:**
   - Go to Settings > Security > Face unlock
   - Set up face recognition if not already configured
   - Ensure it's enabled for app authentication

2. **Browser Settings:**
   - Use Chrome (recommended for Android)
   - Ensure biometric authentication is enabled
   - Grant the website permission to use biometrics

3. **During Enrollment:**
   - When prompted, choose face recognition if multiple options appear
   - Complete the face scan when your device prompts you

### For Windows Devices

1. **Enable Windows Hello:**
   - Go to Settings > Accounts > Sign-in options
   - Set up Windows Hello Face (if available)
   - Alternatively, set up Windows Hello Fingerprint or PIN

2. **Browser Settings:**
   - Use Microsoft Edge or Chrome
   - Ensure Windows Hello is enabled in browser settings
   - Grant the website permission to use Windows Hello

3. **During Enrollment:**
   - When prompted, choose Windows Hello Face if available
   - Complete the face recognition when Windows prompts you

### For macOS Devices

1. **Enable Touch ID or Face ID:**
   - macOS typically uses Touch ID (fingerprint) rather than face recognition
   - Go to System Settings > Touch ID & Password
   - Set up Touch ID if available
   - For newer Macs with Face ID support, configure it in System Settings

2. **Browser Settings:**
   - Use Safari or Chrome
   - Ensure biometric authentication is enabled
   - Grant the website permission to use biometrics

## Troubleshooting

### "Biometric authentication is not available"

**Possible causes:**
- Device doesn't have biometric sensors
- Biometric authentication is not set up on the device
- Browser doesn't support WebAuthn
- Website is not using HTTPS (WebAuthn requires secure context)

**Solutions:**
1. Check if your device has biometric capabilities
2. Set up face recognition, fingerprint, or other biometrics in device settings
3. Use a modern browser (Chrome, Firefox, Safari, Edge)
4. Ensure you're accessing the website over HTTPS or localhost

### "Authentication prompt doesn't appear"

**Possible causes:**
- Browser blocking the authentication request
- Device settings preventing biometric authentication
- Multiple authentication methods available and user needs to choose
- Authentication prompt is hidden or minimized

**Solutions:**
1. Check browser permissions for the website
2. Look for authentication prompts in browser notifications or system notifications
3. Check device settings for biometric authentication permissions
4. Try a different browser
5. Ensure the website has focus (click on the browser window)

### "Wrong biometric method is being used"

**Important**: The system will use the SAME biometric method you used during enrollment. If you enrolled with fingerprint, you must use fingerprint to vote. If you enrolled with face recognition, you must use face recognition to vote.

**Solutions:**
1. Re-enroll using your preferred biometric method
2. Clear your browser's stored credentials and re-enroll
3. Ensure the same device and browser are used for both enrollment and voting

### "Face recognition works on my device but not in the browser"

**Possible causes:**
- Browser doesn't have permission to use face recognition
- Browser settings block biometric authentication
- Website permissions are not granted

**Solutions:**
1. Grant browser permission to use biometrics
2. Check website permissions in browser settings
3. Try a different browser
4. Ensure the website is using HTTPS

## Best Practices

1. **Use the same device and browser** for enrollment and voting
2. **Enable all available biometric methods** on your device to have options
3. **Grant necessary permissions** to your browser and the website
4. **Complete the authentication promptly** when prompted (timeout is 2 minutes)
5. **Re-enroll if you switch devices** or browsers

## Device-Specific Notes

### iOS (iPhone/iPad)
- Face ID is preferred when available
- Touch ID (fingerprint) is used on older devices
- Safari has the best WebAuthn support on iOS

### Android
- Face recognition availability varies by device and Android version
- Fingerprint is more commonly available
- Chrome has the best WebAuthn support on Android

### Windows
- Windows Hello Face requires compatible hardware
- Windows Hello Fingerprint is more commonly available
- Windows Hello PIN can also be used as a fallback
- Edge and Chrome have good WebAuthn support on Windows

### macOS
- Touch ID (fingerprint) is the primary biometric method
- Face ID is available on newer Mac models
- Safari and Chrome have good WebAuthn support on macOS

## Security Considerations

- **Biometric data never leaves your device** - it's processed locally
- **Only cryptographic hashes are stored** on the blockchain
- **The same biometric must be used** for both enrollment and voting
- **Credential ID is stored locally** to ensure the same authenticator is used
- **User verification is required** - no authentication bypass is possible

## Getting Help

If you're still experiencing issues:

1. Check the browser console for error messages
2. Verify your device has biometric capabilities enabled
3. Try a different browser
4. Ensure you're using HTTPS or localhost
5. Check device and browser permissions
6. Review the troubleshooting section in README.md

## Technical Details

The app uses:
- `authenticatorAttachment: 'platform'` - Requires platform authenticators (built-in biometrics)
- `userVerification: 'required'` - Requires biometric verification
- `allowCredentials` - Restricts to the enrolled credential
- `transports: ['internal']` - Prefers internal authenticators (face, fingerprint)

These settings ensure that:
- Only platform authenticators are used (no external security keys unless specifically configured)
- Biometric verification is always required
- The same credential is used for both enrollment and voting
- Internal device biometrics are preferred

