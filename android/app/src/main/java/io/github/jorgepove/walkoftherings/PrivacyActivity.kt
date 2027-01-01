package io.github.jorgepove.walkoftherings

import android.app.Activity
import android.app.AlertDialog
import android.os.Bundle

/** Qué hace la app con los pasos. Android la abre desde su pantalla de permisos. */
class PrivacyActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        AlertDialog.Builder(this)
            .setTitle(R.string.privacy_title)
            .setMessage(R.string.privacy_text)
            .setPositiveButton(android.R.string.ok, null)
            .setOnDismissListener { finish() }
            .show()
    }
}
