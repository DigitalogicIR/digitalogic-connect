package com.carriez.flutter_hbb

import android.app.Application
import android.content.Context
import android.net.wifi.WifiManager
import android.util.Log
import ffi.FFI

class MainApplication : Application() {
    internal val documentStorage by lazy { DocumentStorage(this) }

    @androidx.annotation.Keep
    fun rustDocumentStorage(request: String): String = documentStorage.request(request)

    private var multicastLock: WifiManager.MulticastLock? = null
    private var activityVisible = false
    private var hostActive = false
    private val discoveryPreferences by lazy {
        getSharedPreferences("connect_discovery", Context.MODE_PRIVATE)
    }

    fun setConnectDiscovery(enabled: Boolean) {
        discoveryPreferences.edit().putBoolean("allow_multicast", enabled).apply()
        updateConnectDiscovery()
    }

    fun setConnectActivityVisible(visible: Boolean) {
        activityVisible = visible
        updateConnectDiscovery()
    }

    fun setConnectHostActive(active: Boolean) {
        hostActive = active
        updateConnectDiscovery()
    }

    private fun updateConnectDiscovery() {
        val enabled = (activityVisible || hostActive) &&
            discoveryPreferences.getBoolean("allow_multicast", false)
        if (enabled && multicastLock == null) {
            val wifi = getSystemService(Context.WIFI_SERVICE) as? WifiManager ?: return
            try {
                multicastLock = wifi.createMulticastLock("DigitalogicConnect").apply {
                    setReferenceCounted(false)
                    acquire()
                }
            } catch (error: SecurityException) {
                Log.w(TAG, "Local discovery permission is unavailable", error)
            }
        } else if (!enabled) {
            multicastLock?.let { if (it.isHeld) it.release() }
            multicastLock = null
        }
    }

    companion object {
        private const val TAG = "MainApplication"
    }

    override fun onCreate() {
        super.onCreate()
        Log.d(TAG, "App start")
        FFI.onAppStart(applicationContext)
    }
}
