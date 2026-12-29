# Dusk Community for Android

The Android companion targets Android 15 (API 35) and runs on Android 8.0 (API 26) or later. It requests only Internet access. Android backups and cleartext HTTP are disabled.

## Build the APK

Use Windows PowerShell 5.1 or PowerShell 7 on Windows with JDK 17, Android SDK Platform 35 and SDK Build Tools 35.0.1. Set `JAVA_HOME` to the JDK and `ANDROID_HOME` to the Android SDK. Run the commands below from the repository root. No Gradle or dependency download is needed.

For your **first personal build**, create a new signing identity.

```powershell
.\android\build.ps1 -InitializeSigningKey
```

Reuse that identity for every subsequent build.

```powershell
.\android\build.ps1
```

The APK is written to `..\release\Dusk-Android.apk` relative to the repository root. Use `-OutputDirectory` to change it. For a custom toolchain, pass `-Jdk` (JDK root), `-BuildTools` (folder containing aapt2.exe) and `-Platform` (path to android.jar). The script compiles the Java sources in this folder, assembles the icon and manifest, aligns the APK, signs it and checks the resulting package.

## Keep the signing key private

The first build creates a user-only folder at `$env:USERPROFILE\.dusk-community-signing`. It contains a PKCS#12 keystore and a separate password file. Keep both outside the repository. Back them up in encrypted storage, keep the password separate and never attach either file to a release. To rebuild on another machine, restore both files in a private directory and pass its path with `-SigningDirectory`.

Android requires the same signing identity for updates. A personal build cannot update an official installation. Increase `android:versionCode` and update `android:versionName` in [AndroidManifest.xml](AndroidManifest.xml) before publishing a new release.

## Verify a build

The build prints the signing certificate fingerprint and the file hash. To check a downloaded APK independently, run these commands from the repository root.

```powershell
$tools = "$env:ANDROID_HOME\build-tools\35.0.1"
$apk = "..\release\Dusk-Android.apk"
& "$tools\apksigner.bat" verify --verbose --print-certs $apk
& "$tools\zipalign.exe" -c -P 16 4 $apk
& "$tools\aapt2.exe" dump badging $apk
Get-FileHash $apk -Algorithm SHA256
```

Check that the package name is `online.draftworks.dusk.community` and the launcher is `DuskActivity`. Compare the APK hash against the checksum for that exact download.

Official Dusk Community Android builds use this signing certificate SHA-256 fingerprint.

```text
3c1f02512ae2ada00489bddc614ec9f81f72ffa6febf4918d60522b1600ec2c8
```

A build signed with your own key will have a different fingerprint.
