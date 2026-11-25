package net.b3da.nnn

import android.app.Activity
import android.content.Intent
import android.util.Log
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import java.util.UUID
import com.facebook.react.modules.core.DeviceEventManagerModule

class ShareReceiverModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext), ActivityEventListener {

    override fun initialize() {
        super.initialize()
        reactContext.addActivityEventListener(this)
    }

    override fun invalidate() {
        reactContext.removeActivityEventListener(this)
        super.invalidate()
    }

    override fun getName(): String = "ShareReceiver"

    private val shareIdExtra = "net.b3da.nnn.share.id"

    private fun extract(intent: Intent): WritableMap? = synchronized(intent) {
        val data = ShareUtils.extractShareData(intent, reactContext) ?: return@synchronized null
        val id = intent.getStringExtra(shareIdExtra) ?: UUID.randomUUID().toString().also {
            intent.putExtra(shareIdExtra, it)
        }
        data.putString("id", id)
        data
    }

    @ReactMethod
    fun getInitialShare(promise: Promise) {
        try {
            val activity = reactContext.currentActivity
            val intent = activity?.intent
            if (intent != null) {
                val data = extract(intent)
                promise.resolve(data)
            } else {
                promise.resolve(null)
            }
        } catch (e: Exception) {
            promise.reject("E_SHARE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun clearInitialShare(id: String, promise: Promise) {
        try {
            val activity = reactContext.currentActivity
            val intent = activity?.intent
            if (intent != null) synchronized(intent) {
                if (intent.getStringExtra(shareIdExtra) != id) return@synchronized
                intent.action = null
                intent.data = null
                intent.removeExtra(Intent.EXTRA_TEXT)
                intent.removeExtra(Intent.EXTRA_STREAM)
                intent.removeExtra(Intent.EXTRA_SUBJECT)
                intent.removeExtra("nnn_open_path")
                intent.removeExtra("nnn_open_name")
                intent.removeExtra("nnn_open_too_big")
                intent.removeExtra(shareIdExtra)
            }
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("E_CLEAR_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun returnToCaller(promise: Promise) {
        val activity = reactContext.currentActivity
        if (activity == null) {
            promise.resolve(false)
            return
        }
        activity.runOnUiThread {
            if (activity.isTaskRoot) {
                activity.moveTaskToBack(true)
            } else {
                activity.finish()
            }
            promise.resolve(true)
        }
    }

    @ReactMethod
    fun addListener(eventName: String) {}

    @ReactMethod
    fun removeListeners(count: Int) {}

    override fun onNewIntent(intent: Intent) {
        try {
            val data = extract(intent)
            if (data != null) {
                reactContext
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                    .emit("onShareReceived", data)
            }
        } catch (e: Exception) {
            Log.e("ShareReceiverModule", "Error in onNewIntent: ${e.message}", e)
        }
    }

    override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {}
}
