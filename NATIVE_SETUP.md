# Uyghur AI Native Keyboard Setup Guide

This guide explains how to turn this React application into a system-wide keyboard extension for iOS and Android.

## 1. iOS Setup (Xcode)

### Create the Target
1. Open the project in Xcode: `npx cap open ios`.
2. Go to **File > New > Target**.
3. Select **Custom Keyboard Extension**. Name it `UyghurKeyboard`.

### KeyboardViewController.swift
Replace the contents of your `KeyboardViewController.swift` with the following logic to bridge your React app:

```swift
import UIKit
import Capacitor

class KeyboardViewController: UIInputViewController {
    var capViewController: CAPBridgeViewController!

    override func viewDidLoad() {
        super.viewDidLoad()
        
        // Initialize Capacitor Bridge
        capViewController = CAPBridgeViewController()
        
        // Add as child view controller
        self.addChild(capViewController)
        self.view.addSubview(capViewController.view)
        capViewController.view.frame = self.view.bounds
        capViewController.didMove(toParent: self)
    }

    override func viewWillLayoutSubviews() {
        super.viewWillLayoutSubviews()
        capViewController.view.frame = self.view.bounds
    }
}
```

### Permissions (Info.plist)
In the `Info.plist` of your **Keyboard Extension target**:
1. Find `NSExtension` > `NSExtensionAttributes`.
2. Set `RequestsOpenAccess` to `YES`. This allows the keyboard to use the network for Gemini AI calls.

---

## 2. Android Setup (Android Studio)

### Manifest Registration
Add this to your `AndroidManifest.xml` inside the `<application>` tag:

```xml
<service
    android:name=".UyghurInputMethodService"
    android:label="ئۇيغۇر AI Keyboard"
    android:permission="android.permission.BIND_INPUT_METHOD">
    <intent-filter>
        <action android:name="android.view.InputMethod" />
    </intent-filter>
    <meta-data
        android:name="android.view.im"
        android:resource="@xml/method" />
</service>
```

### InputMethodService.kt
Create a new class `UyghurInputMethodService.kt`:

```kotlin
package com.uyghur.ai

import android.inputmethodservice.InputMethodService
import android.view.View
import android.webkit.WebView
import android.webkit.WebViewClient

class UyghurInputMethodService : InputMethodService() {
    override fun onCreateInputView(): View {
        val webView = WebView(this)
        webView.settings.javaScriptEnabled = true
        webView.webViewClient = WebViewClient()
        
        // Load the Capacitor local server URL
        webView.loadUrl("http://localhost:8080") 
        
        return webView
    }
}
```

---

## 3. Sharing Data (App Groups)
To share the RAG Knowledge Base between the app and the keyboard:
- **iOS:** Enable the "App Groups" capability for both targets in Xcode.
- **Android:** Use `SharedPreferences` with `MODE_WORLD_READABLE` (deprecated, use a ContentProvider for modern Android).

## 4. Environment Variables
Ensure your `.env` file contains:
`VITE_GEMINI_API_KEY=your_key`
