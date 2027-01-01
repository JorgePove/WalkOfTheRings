package io.github.jorgepove.walkoftherings

import android.content.res.Configuration
import android.os.Bundle
import androidx.activity.enableEdgeToEdge
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        val splash = installSplashScreen()
        registerPlugin(StepsPlugin::class.java)
        registerPlugin(PhonePlugin::class.java)
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        paintBackground()

        // La pantalla de inicio se queda hasta que la web ha pintado, con un tope por si algo falla.
        val limit = System.currentTimeMillis() + SPLASH_LIMIT_MS
        splash.setKeepOnScreenCondition { !PhonePlugin.ready && System.currentTimeMillis() < limit }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        paintBackground()
    }

    /** Con el color del tema no hay destellos al arrancar ni al abrir el teclado. */
    private fun paintBackground() {
        bridge?.webView?.setBackgroundColor(getColor(R.color.background))
    }

    private companion object {
        const val SPLASH_LIMIT_MS = 4000L
    }
}
