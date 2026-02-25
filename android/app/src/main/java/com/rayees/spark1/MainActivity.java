package com.rayees.spark1;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebView;
import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.util.Log;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * MISSION-CRITICAL DRONE TRANSMITTER ACTIVITY
 * 
 * This implementation provides:
 * - True edge-to-edge display for Android 10-15
 * - WiFi network binding for drone AP (no internet) connections
 * - Gesture navigation insets handling
 * - Display cutouts (notches, punch holes) support
 * 
 * ANDROID 15 WIFI FIX:
 * When connected to ESP32's AP (no internet), Android may route
 * WebSocket traffic through mobile data instead. We use
 * ConnectivityManager.bindProcessToNetwork() to force all traffic
 * through the WiFi network, ensuring reliable drone communication.
 * 
 * SOLUTION:
 * - WindowCompat.setDecorFitsSystemWindows(window, false)
 * - WindowInsetsControllerCompat for modern immersive mode
 * - Network binding for WiFi-only communication
 * - LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
 */
public class MainActivity extends BridgeActivity {
    
    private static final String TAG = "SPARK1";
    
    // WiFi network binding for Android 15+ support
    private ConnectivityManager connectivityManager;
    private ConnectivityManager.NetworkCallback wifiNetworkCallback;
    private boolean isNetworkBound = false;
    
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // CRITICAL: Configure edge-to-edge BEFORE super.onCreate()
        // This ensures the window is configured before any view inflation
        configureEdgeToEdge();
        
        super.onCreate(savedInstanceState);
        
        // Enable WebView debugging (TODO: make conditional on BuildConfig.DEBUG in production)
        WebView.setWebContentsDebuggingEnabled(true);
        
        // Register fullscreen plugin for JavaScript control
        registerPlugin(FullscreenPlugin.class);
        
        // Keep screen on for drone control (safety feature)
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        
        // [v3.4 FIX] Bind to WiFi network to prevent Android routing through mobile data
        bindToWifiNetwork();
        
        // Apply immersive mode after content is created
        enableTrueImmersiveMode();
    }
    
    /**
     * Bind app traffic to WiFi network even when no internet is detected.
     * 
     * WHY THIS IS NEEDED (Android 10-15):
     * When phone connects to ESP32 AP (which has no internet), Android may:
     * 1. Keep WiFi connected but mark it as "no internet"
     * 2. Route all app traffic through mobile data instead
     * 3. WebSocket to 192.168.4.1 fails because it's only reachable via WiFi
     * 
     * SOLUTION:
     * Request a WiFi network without internet capability requirement,
     * then bind all process traffic to that network.
     */
    private void bindToWifiNetwork() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) {
            return; // Network binding not available before Android 5.0
        }
        
        connectivityManager = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        if (connectivityManager == null) {
            Log.e(TAG, "ConnectivityManager not available");
            return;
        }
        
        // Build network request for WiFi WITHOUT requiring internet
        NetworkRequest.Builder builder = new NetworkRequest.Builder()
            .addTransportType(NetworkCapabilities.TRANSPORT_WIFI);
        
        // For Android 6.0+: Remove internet requirement (this is the key!)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            builder.removeCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        }
        
        NetworkRequest wifiRequest = builder.build();
        
        wifiNetworkCallback = new ConnectivityManager.NetworkCallback() {
            @Override
            public void onAvailable(Network network) {
                Log.i(TAG, "WiFi network available, binding process...");
                
                // Bind ALL process traffic to this WiFi network
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    connectivityManager.bindProcessToNetwork(network);
                } else {
                    ConnectivityManager.setProcessDefaultNetwork(network);
                }
                
                isNetworkBound = true;
                Log.i(TAG, "✓ Process bound to WiFi - WebSocket will use WiFi");
            }
            
            @Override
            public void onLost(Network network) {
                Log.w(TAG, "WiFi network lost, unbinding...");
                
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    connectivityManager.bindProcessToNetwork(null);
                } else {
                    ConnectivityManager.setProcessDefaultNetwork(null);
                }
                
                isNetworkBound = false;
            }
            
            @Override
            public void onUnavailable() {
                Log.w(TAG, "WiFi network unavailable");
                isNetworkBound = false;
            }
        };
        
        try {
            connectivityManager.requestNetwork(wifiRequest, wifiNetworkCallback);
            Log.i(TAG, "WiFi network request registered");
        } catch (Exception e) {
            Log.e(TAG, "Failed to request WiFi network: " + e.getMessage());
        }
    }
    
    @Override
    public void onDestroy() {
        super.onDestroy();
        
        // Cleanup network callback
        if (connectivityManager != null && wifiNetworkCallback != null) {
            try {
                connectivityManager.unregisterNetworkCallback(wifiNetworkCallback);
                Log.i(TAG, "WiFi network callback unregistered");
            } catch (Exception e) {
                Log.e(TAG, "Failed to unregister network callback: " + e.getMessage());
            }
        }
        
        // Unbind from network
        if (isNetworkBound && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            connectivityManager.bindProcessToNetwork(null);
        }
    }
    
    /**
     * Configure true edge-to-edge display.
     * 
     * WHY THIS WORKS:
     * setDecorFitsSystemWindows(false) tells the system:
     * "Don't reserve space for system bars, let my content draw behind them"
     * 
     * This is the ROOT FIX for the white/black bar issue.
     */
    private void configureEdgeToEdge() {
        Window window = getWindow();
        
        // CRITICAL FIX: Tell Android to NOT reserve space for system bars
        // This is the single most important line - it makes content draw edge-to-edge
        WindowCompat.setDecorFitsSystemWindows(window, false);
        
        // Make system bars fully transparent so content shows through
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        
        // For Android 10+: Handle display cutouts (notches, punch holes)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            // SHORT_EDGES allows content to extend into cutout area in landscape
            // This is ESSENTIAL for true edge-to-edge in landscape mode
            window.getAttributes().layoutInDisplayCutoutMode = 
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        
        // Ensure window draws system bar backgrounds (required for transparency to work)
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        
        // Clear deprecated fullscreen flag - we use WindowInsetsController instead
        window.clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
    }
    
    /**
     * Enable true immersive mode using modern WindowInsetsControllerCompat API.
     * 
     * WHY NOT setSystemUiVisibility()?
     * - Deprecated in Android 11 (API 30)
     * - Doesn't work correctly with gesture navigation
     * - WindowInsetsControllerCompat is the modern replacement
     */
    private void enableTrueImmersiveMode() {
        Window window = getWindow();
        View decorView = window.getDecorView();
        
        // Get the modern insets controller (works on API 21+, properly handles API 30+)
        WindowInsetsControllerCompat insetsController = 
            WindowCompat.getInsetsController(window, decorView);
        
        if (insetsController != null) {
            // Hide BOTH status bar and navigation bar
            // systemBars() = status bar + navigation bar + caption bar
            insetsController.hide(WindowInsetsCompat.Type.systemBars());
            
            // SYSTEM_BARS_BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE means:
            // - Bars stay hidden during normal use
            // - Swiping from edge reveals bars temporarily
            // - Bars auto-hide after a delay
            // This is the proper immersive sticky behavior for drone control
            insetsController.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
        }
        
        // FALLBACK for older devices (pre-API 30)
        // This handles edge cases where WindowInsetsControllerCompat might not fully work
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            decorView.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN
            );
        }
    }
    
    /**
     * Re-apply immersive mode when window gains focus.
     * 
     * WHY THIS IS NEEDED:
     * Android may reset system UI visibility when:
     * - App returns from background
     * - Dialog is dismissed
     * - Orientation changes
     * 
     * This ensures immersive mode is always active.
     */
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enableTrueImmersiveMode();
        }
    }
    
    /**
     * Capacitor Plugin for JavaScript control of fullscreen mode.
     * Allows transmitter HTML pages to programmatically control immersive mode.
     */
    @CapacitorPlugin(name = "Fullscreen")
    public static class FullscreenPlugin extends Plugin {
        
        @PluginMethod
        public void enableImmersive(PluginCall call) {
            getBridge().getActivity().runOnUiThread(() -> {
                try {
                    MainActivity activity = (MainActivity) getBridge().getActivity();
                    activity.enableTrueImmersiveMode();
                    call.resolve();
                } catch (Exception e) {
                    call.reject("Failed to enable immersive mode", e);
                }
            });
        }
        
        @PluginMethod
        public void disableImmersive(PluginCall call) {
            getBridge().getActivity().runOnUiThread(() -> {
                try {
                    Window window = getBridge().getActivity().getWindow();
                    View decorView = window.getDecorView();
                    
                    WindowInsetsControllerCompat insetsController = 
                        WindowCompat.getInsetsController(window, decorView);
                    
                    if (insetsController != null) {
                        insetsController.show(WindowInsetsCompat.Type.systemBars());
                    }
                    call.resolve();
                } catch (Exception e) {
                    call.reject("Failed to disable immersive mode", e);
                }
            });
        }
    }
}
