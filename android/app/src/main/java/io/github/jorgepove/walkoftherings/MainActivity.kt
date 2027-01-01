package io.github.jorgepove.walkoftherings

import android.content.res.Configuration
import android.os.Bundle
import androidx.activity.enableEdgeToEdge
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.splashscreen.SplashScreenViewProvider
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    private var webPainted = false
    private var splash: SplashScreenViewProvider? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        // La pantalla de inicio tapa la web hasta que está dibujada, con un tope por si algo falla.
        installSplashScreen().setOnExitAnimationListener { screen ->
            splash = screen
            if (webPainted) showWeb() else screen.view.postDelayed(::showWeb, SPLASH_LIMIT_MS)
        }
        registerPlugin(StepsPlugin::class.java)
        registerPlugin(PhonePlugin::class.java)
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
    }

    /** Retira la pantalla de inicio. Hasta ahora el fondo de la web era del mismo color (capacitor.config.json). */
    fun showWeb() {
        webPainted = true
        paintBackground()
        val screen = splash ?: return
        splash = null
        screen.view.animate().alpha(0f).setDuration(SPLASH_FADE_MS).withEndAction(screen::remove)
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        if (webPainted) paintBackground()
    }

    /** Con el color del tema no hay destellos al abrir el teclado. */
    private fun paintBackground() {
        bridge?.webView?.setBackgroundColor(getColor(R.color.background))
    }

    private companion object {
        const val SPLASH_LIMIT_MS = 8000L
        const val SPLASH_FADE_MS = 200L
    }
}
