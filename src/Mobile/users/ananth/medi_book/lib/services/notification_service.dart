// lib/services/notification_service.dart

import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:timezone/data/latest_all.dart' as tz;
import 'package:timezone/timezone.dart' as tz;
import 'package:workmanager/workmanager.dart';

import '../models/appointment.dart';

const String _kBgSyncTaskName = 'mediBookAppointmentSyncTask';
const String _kBgSyncUniqueName = 'mediBookAppointmentSyncUnique';
const String _kPrefTokenKey = 'bg_notif_auth_token';
const String _kPrefBaseUrlKey = 'bg_notif_base_url';
const String _kPref7dKey = 'notif_pref_7d';
const String _kPref1dKey = 'notif_pref_1d';
const String _kPref3hKey = 'notif_pref_3h';

/// Top-level entry point required by Workmanager for background execution.
@pragma('vm:entry-point')
void callbackDispatcher() {
  Workmanager().executeTask((task, inputData) async {
    if (task == _kBgSyncTaskName) {
      try {
        await NotificationService.initLocalNotificationsOnly();
        final prefs = await SharedPreferences.getInstance();
        final token = prefs.getString(_kPrefTokenKey);
        final baseUrl = prefs.getString(_kPrefBaseUrlKey);
        if (token == null || token.isEmpty || baseUrl == null || baseUrl.isEmpty) {
          return true;
        }

        final response = await http
            .get(
              Uri.parse('$baseUrl/v1/Appointment/Patient/GetMyAppointmentList'),
              headers: {'Authorization': 'Bearer $token'},
            )
            .timeout(const Duration(seconds: 25));

        if (response.statusCode == 200) {
          final decoded = jsonDecode(response.body) as Map<String, dynamic>;
          final List raw = decoded['data'] ?? [];
          final appointments = raw
              .cast<Map<String, dynamic>>()
              .map(Appointment.fromApiJson)
              .where((a) =>
                  a.doctorName.isNotEmpty ||
                  a.patientName.isNotEmpty ||
                  a.date.isNotEmpty ||
                  a.appointmentId != 0)
              .toList();

          await NotificationService.syncAppointments(appointments);
        }
      } catch (e) {
        debugPrint('Workmanager sync error: $e');
      }
    }
    return true;
  });
}

class NotificationService {
  NotificationService._();

  static final FlutterLocalNotificationsPlugin _plugin =
      FlutterLocalNotificationsPlugin();
  static bool _initialized = false;

  static const AndroidNotificationChannel _channel = AndroidNotificationChannel(
    'appointment_reminders',
    'Appointment Reminders',
    description: 'Reminders 7 days, 1 day, and 3 hours before appointments',
    importance: Importance.high,
  );

  /// Initializes local notifications + timezone + Workmanager periodic sync.
  static Future<void> init() async {
    await initLocalNotificationsOnly();

    // Request runtime permissions
    final androidPlugin = _plugin.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
    await androidPlugin?.requestNotificationsPermission();
    await androidPlugin?.requestExactAlarmsPermission();

    final iosPlugin = _plugin.resolvePlatformSpecificImplementation<
        IOSFlutterLocalNotificationsPlugin>();
    await iosPlugin?.requestPermissions(alert: true, badge: true, sound: true);

    // Register periodic background sync (Option B: syncs outside-app changes).
    // Workmanager.registerPeriodicTask is only supported on Android.
    if (defaultTargetPlatform == TargetPlatform.android) {
      try {
        await Workmanager().initialize(callbackDispatcher, isInDebugMode: kDebugMode);
        await Workmanager().registerPeriodicTask(
          _kBgSyncUniqueName,
          _kBgSyncTaskName,
          frequency: const Duration(hours: 12),
          existingWorkPolicy: ExistingWorkPolicy.keep,
          constraints: Constraints(networkType: NetworkType.connected),
        );
      } catch (e) {
        debugPrint('Workmanager init error: $e');
      }
    }
  }

  /// Lightweight init usable from both foreground and Workmanager isolate.
  static Future<void> initLocalNotificationsOnly() async {
    if (_initialized) return;
    tz.initializeTimeZones();

    const androidSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
    const iosSettings = DarwinInitializationSettings(
      requestAlertPermission: false,
      requestBadgePermission: false,
      requestSoundPermission: false,
    );

    await _plugin.initialize(
      const InitializationSettings(android: androidSettings, iOS: iosSettings),
    );

    final androidPlugin = _plugin.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
    await androidPlugin?.createNotificationChannel(_channel);

    _initialized = true;
  }

  /// Persist auth token & base URL so background Workmanager can fetch appointments.
  static Future<void> saveAuthContext({
    required String token,
    required String baseUrl,
  }) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kPrefTokenKey, token);
    await prefs.setString(_kPrefBaseUrlKey, baseUrl);
  }

  /// Clear persisted auth context on logout.
  static Future<void> clearAuthContext() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_kPrefTokenKey);
    await prefs.remove(_kPrefBaseUrlKey);
    await _plugin.cancelAll();
  }

  /// Returns whether each appointment reminder interval is enabled.
  static Future<({bool days7, bool day1, bool hours3})> getReminderPrefs() async {
    final prefs = await SharedPreferences.getInstance();
    return (
      days7: prefs.getBool(_kPref7dKey) ?? true,
      day1: prefs.getBool(_kPref1dKey) ?? true,
      hours3: prefs.getBool(_kPref3hKey) ?? true,
    );
  }

  /// Updates one or more appointment reminder interval preferences.
  static Future<void> setReminderPref({
    bool? days7,
    bool? day1,
    bool? hours3,
  }) async {
    final prefs = await SharedPreferences.getInstance();
    if (days7 != null) await prefs.setBool(_kPref7dKey, days7);
    if (day1 != null) await prefs.setBool(_kPref1dKey, day1);
    if (hours3 != null) await prefs.setBool(_kPref3hKey, hours3);
  }

  /// Syncs scheduled reminders for a list of appointments.
  static Future<void> syncAppointments(List<Appointment> appointments) async {
    await initLocalNotificationsOnly();
    for (final apt in appointments) {
      if (apt.appointmentId == 0) continue;
      if (apt.status == AppointmentStatus.upcoming) {
        await scheduleAppointmentReminders(apt);
      } else {
        await cancelAppointmentReminders(apt.appointmentId);
      }
    }
  }

  /// Schedules 3 reminders (7 days, 1 day, 3 hours before) for an appointment.
  static Future<void> scheduleAppointmentReminders(Appointment apt) async {
    if (apt.appointmentId == 0) return;
    final apptDateTime = _parseAppointmentDateTime(apt.date, apt.slotStartTime);
    if (apptDateTime == null) {
      debugPrint('NotificationService: could not parse date/time for appt #${apt.appointmentId} (date="${apt.date}", time="${apt.slotStartTime}")');
      return;
    }

    final now = DateTime.now();
    final doctor = apt.doctorName.isNotEmpty ? apt.doctorName : 'your doctor';
    final prefs = await getReminderPrefs();

    final reminders = <({int offsetId, Duration before, String label, bool enabled})>[
      (offsetId: 1, before: const Duration(days: 7), label: 'in 7 days', enabled: prefs.days7),
      (offsetId: 2, before: const Duration(days: 1), label: 'tomorrow', enabled: prefs.day1),
      (offsetId: 3, before: const Duration(hours: 3), label: 'in 3 hours', enabled: prefs.hours3),
    ];

    for (final r in reminders) {
      final trigger = apptDateTime.subtract(r.before);
      final notifId = apt.appointmentId * 10 + r.offsetId;
      if (!r.enabled || !trigger.isAfter(now)) {
        debugPrint('NotificationService: skipped ${r.label} for appt #${apt.appointmentId} (enabled=${r.enabled}, trigger=$trigger)');
        await _plugin.cancel(notifId);
        continue;
      }

      debugPrint('NotificationService: scheduled ${r.label} (id=$notifId) for appt #${apt.appointmentId} at $trigger');

      await _plugin.zonedSchedule(
        notifId,
        'Upcoming Appointment Reminder',
        'You have an appointment with $doctor ${r.label} (${apt.date} at ${apt.slotStartTime}).',
        tz.TZDateTime.from(trigger, tz.local),
        NotificationDetails(
          android: AndroidNotificationDetails(
            _channel.id,
            _channel.name,
            channelDescription: _channel.description,
            importance: Importance.high,
            priority: Priority.high,
          ),
          iOS: const DarwinNotificationDetails(
            presentAlert: true,
            presentBanner: true,
            presentList: true,
            presentBadge: true,
            presentSound: true,
          ),
        ),
        androidScheduleMode: AndroidScheduleMode.exactAllowWhileIdle,
        uiLocalNotificationDateInterpretation:
            UILocalNotificationDateInterpretation.absoluteTime,
      );
    }
  }

  /// Cancels all 3 reminders for a given appointment ID.
  static Future<void> cancelAppointmentReminders(int appointmentId) async {
    if (appointmentId == 0) return;
    await _plugin.cancel(appointmentId * 10 + 1);
    await _plugin.cancel(appointmentId * 10 + 2);
    await _plugin.cancel(appointmentId * 10 + 3);
  }

  /// Parses date ("Mon dd, yyyy" or "MM/dd/yyyy") and time ("09:00 AM" / "14:30").
  static DateTime? _parseAppointmentDateTime(String dateStr, String timeStr) {
    try {
      int year = 0, month = 0, day = 0;
      final cleanDate = dateStr.trim();

      if (cleanDate.contains(',')) {
        // Format: "Jun 26, 2026"
        const months = {
          'Jan': 1, 'Feb': 2, 'Mar': 3, 'Apr': 4, 'May': 5, 'Jun': 6,
          'Jul': 7, 'Aug': 8, 'Sep': 9, 'Oct': 10, 'Nov': 11, 'Dec': 12,
        };
        final parts = cleanDate.replaceAll(',', '').split(RegExp(r'\s+'));
        if (parts.length >= 3) {
          month = months[parts[0]] ?? 0;
          day = int.parse(parts[1]);
          year = int.parse(parts[2]);
        }
      } else if (cleanDate.contains('/')) {
        // Format: "MM/dd/yyyy"
        final parts = cleanDate.split(' ').first.split('/');
        if (parts.length == 3) {
          month = int.parse(parts[0]);
          day = int.parse(parts[1]);
          year = int.parse(parts[2]);
        }
      }

      if (year == 0 || month == 0 || day == 0) return null;

      int hour = 9, minute = 0;
      final cleanTime = timeStr.trim().toUpperCase();
      if (cleanTime.isNotEmpty) {
        final isPm = cleanTime.contains('PM');
        final isAm = cleanTime.contains('AM');
        final numeric = cleanTime.replaceAll(RegExp(r'[APM\s]'), '');
        final tParts = numeric.split(':');
        if (tParts.length >= 2) {
          hour = int.parse(tParts[0]);
          minute = int.parse(tParts[1]);
          if (isPm && hour < 12) hour += 12;
          if (isAm && hour == 12) hour = 0;
        }
      }

      return DateTime(year, month, day, hour, minute);
    } catch (_) {
      return null;
    }
  }
}
