package io.github.jorgepove.walkoftherings

import android.content.Intent
import android.webkit.WebView
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.IOException

/** Lo que una página no puede hacer sola dentro de una app. */
@CapacitorPlugin(name = "Phone")
class PhonePlugin : Plugin() {
    /** La web ya tiene algo que enseñar. En cuanto se pueda dibujar, se retira la pantalla de inicio. */
    @PluginMethod
    fun ready(call: PluginCall) {
        bridge.executeOnMainThread {
            bridge.webView.postVisualStateCallback(0, object : WebView.VisualStateCallback() {
                override fun onComplete(requestId: Long) = (activity as MainActivity).showWeb()
            })
        }
        call.resolve()
    }

    /** Abre el menú de compartir de Android. */
    @PluginMethod
    fun share(call: PluginCall) {
        val intent = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, call.getString("text"))
        activity.startActivity(Intent.createChooser(intent, null))
        call.resolve()
    }

    /** Guarda un texto en el archivo que elija la persona. */
    @PluginMethod
    fun save(call: PluginCall) {
        val intent = Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json")
            .putExtra(Intent.EXTRA_TITLE, call.getString("name"))
        startActivityForResult(call, intent, "saved")
    }

    @ActivityCallback
    private fun saved(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val file = result.data?.data ?: return call.resolve(JSObject().put("saved", false))
        try {
            context.contentResolver.openOutputStream(file, "wt")!!.use { it.write(call.getString("text")!!.toByteArray()) }
            call.resolve(JSObject().put("saved", true))
        } catch (error: IOException) {
            call.reject(error.message ?: error.toString(), error)
        }
    }
}
