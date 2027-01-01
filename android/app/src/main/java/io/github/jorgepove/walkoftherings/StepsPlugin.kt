package io.github.jorgepove.walkoftherings

import android.content.Intent
import android.os.Build
import android.os.ext.SdkExtensions
import androidx.activity.result.ActivityResultLauncher
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.HealthConnectFeatures
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.time.LocalDate
import java.time.Period
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/** Lee de Health Connect los pasos de cada día. Solo lee, y solo pasos. */
@CapacitorPlugin(name = "Steps")
class StepsPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private lateinit var asker: ActivityResultLauncher<Set<String>>
    private var asking: PluginCall? = null

    override fun load() {
        asker = bridge.registerForActivityResult(PermissionController.createRequestPermissionResultContract()) {
            asking?.let(::status)
            asking = null
        }
    }

    override fun handleOnDestroy() = scope.cancel()

    /** Si se puede leer, desde cuándo, y si el móvil cuenta pasos sin ayuda de otra app. */
    @PluginMethod
    fun status(call: PluginCall) = answer(call) { health ->
        val granted = health?.permissionController?.getGrantedPermissions().orEmpty()
        JSObject()
            .put("access", if (health == null) "missing" else if (READ in granted) "granted" else "denied")
            .put("past", PAST in granted)
            .put("counts", countsOnItsOwn())
    }

    /** Abre la pantalla de permisos de Android. Con `past` pide además los pasos de hace más de 30 días. */
    @PluginMethod
    fun request(call: PluginCall) {
        val health = health() ?: return status(call)
        val past = call.getBoolean("past") == true &&
            health.features.getFeatureStatus(HealthConnectFeatures.FEATURE_READ_HEALTH_DATA_HISTORY) == HealthConnectFeatures.FEATURE_STATUS_AVAILABLE
        asking = call
        asker.launch(if (past) setOf(READ, PAST) else setOf(READ))
    }

    /** Total de cada día entre dos fechas, sin contar dos veces lo que han medido varias apps. */
    @PluginMethod
    fun read(call: PluginCall) = answer(call) { health ->
        val from = LocalDate.parse(call.getString("from"))
        val to = LocalDate.parse(call.getString("to"))
        val buckets = health!!.aggregateGroupByPeriod(
            AggregateGroupByPeriodRequest(
                metrics = setOf(StepsRecord.COUNT_TOTAL),
                timeRangeFilter = TimeRangeFilter.between(from.atStartOfDay(), to.plusDays(1).atStartOfDay()),
                timeRangeSlicer = Period.ofDays(1),
            ),
        )
        val days = JSObject()
        for (day in buckets) day.result[StepsRecord.COUNT_TOTAL]?.let { days.put(day.startTime.toLocalDate().toString(), it) }
        JSObject().put("days", days)
    }

    /** Abre los permisos de esta app en Health Connect. */
    @PluginMethod
    fun openSettings(call: PluginCall) {
        val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS").putExtra(Intent.EXTRA_PACKAGE_NAME, context.packageName)
        } else {
            Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS)
        }
        activity.startActivity(intent)
        call.resolve()
    }

    private fun health(): HealthConnectClient? =
        if (HealthConnectClient.getSdkStatus(context) == HealthConnectClient.SDK_AVAILABLE) HealthConnectClient.getOrCreate(context) else null

    /** Desde esta versión, Health Connect cuenta los pasos con el sensor del móvil en cuanto alguna app tiene permiso para leerlos. */
    private fun countsOnItsOwn() =
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE &&
            SdkExtensions.getExtensionVersion(Build.VERSION_CODES.UPSIDE_DOWN_CAKE) >= 20

    private fun answer(call: PluginCall, work: suspend (HealthConnectClient?) -> JSObject) {
        scope.launch {
            try {
                call.resolve(work(health()))
            } catch (error: Exception) {
                call.reject(error.message ?: error.toString(), error)
            }
        }
    }

    private companion object {
        val READ = HealthPermission.getReadPermission(StepsRecord::class)
        const val PAST = HealthPermission.PERMISSION_READ_HEALTH_DATA_HISTORY
    }
}
