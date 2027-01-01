package io.github.jorgepove.walkoftherings

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.metadata.Metadata
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import kotlinx.coroutines.runBlocking

/**
 * Apunta pasos inventados en Health Connect, como haría otra app. Solo está en la copia de desarrollo.
 *
 * adb shell am broadcast -n io.github.jorgepove.walkoftherings.debug/io.github.jorgepove.walkoftherings.FakeStepsReceiver --es day 2027-01-01 --ei steps 6000
 */
class FakeStepsReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val day = LocalDate.parse(intent.getStringExtra("day"))
        val steps = intent.getIntExtra("steps", 0).toLong()
        val zone = ZoneId.systemDefault()
        // Entre las nueve y las once, o en las dos últimas horas si hoy todavía no son las once.
        val end = minOf(day.atTime(11, 0).atZone(zone).toInstant(), Instant.now().minusSeconds(60))
        val start = maxOf(end.minus(Duration.ofHours(2)), day.atStartOfDay(zone).toInstant())
        val pending = goAsync()
        Thread {
            try {
                runBlocking {
                    HealthConnectClient.getOrCreate(context).insertRecords(
                        listOf(StepsRecord(start, zone.rules.getOffset(start), end, zone.rules.getOffset(end), steps, Metadata.manualEntry("fake-$day", System.currentTimeMillis()))),
                    )
                }
                Log.i("FakeSteps", "$day: $steps")
            } catch (error: Exception) {
                Log.e("FakeSteps", "$day: $error")
            } finally {
                pending.finish()
            }
        }.start()
    }
}
