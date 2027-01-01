package io.github.jorgepove.walkoftherings

import android.util.AtomicFile
import android.webkit.JavascriptInterface
import java.io.File
import java.io.FileNotFoundException

/**
 * El viaje, en un archivo. La web lo usa en lugar de `localStorage`, porque lo que guarda una página tarda unos segundos
 * en llegar al disco y se pierde si la app se cierra antes.
 */
class TripFile(folder: File) {
    private val file = AtomicFile(File(folder, "viaje.json"))

    @JavascriptInterface
    fun load(): String? = try {
        file.readFully().decodeToString()
    } catch (_: FileNotFoundException) {
        null
    }

    /** Al volver, ya está en el disco. Si falla, le llega el error a la web y se conserva lo que había. */
    @JavascriptInterface
    fun save(text: String) {
        val stream = file.startWrite()
        try {
            stream.write(text.encodeToByteArray())
            file.finishWrite(stream)
        } catch (error: Exception) {
            file.failWrite(stream)
            throw error
        }
    }
}
