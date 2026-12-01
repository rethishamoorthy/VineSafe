
// const express = require("express");
// const router = express.Router();
// const db = require("../database/db");

// const { saveToExcel } = require("../excel");

// const {
//   sendPushNotification,
// } = require("../services/notificationService");

// // =====================================================
// // ALERT THRESHOLDS
// // =====================================================

// const TEMP_LOW = 18;
// const TEMP_HIGH = 30;

// const HUM_LOW = 40;
// const HUM_HIGH = 70;

// const GAS_HIGH = 600;

// // =====================================================
// // SEND NOTIFICATION TO ALL SAVED DEVICES
// // =====================================================

// function sendAlertNotification(alert) {
//   const tokenSql = `
//     SELECT expo_push_token
//     FROM push_tokens
//   `;

//   db.query(tokenSql, async (tokenError, tokens) => {
//     if (tokenError) {
//       console.error(
//         "❌ Failed to get push tokens:",
//         tokenError.message
//       );
//       return;
//     }

//     if (!tokens || tokens.length === 0) {
//       console.log("⚠️ No Expo push tokens found");
//       return;
//     }

//     console.log(
//       `📱 Sending notification to ${tokens.length} device(s)`
//     );

//     for (const tokenRow of tokens) {
//       const expoPushToken =
//         tokenRow.expo_push_token;

//       try {
//         await sendPushNotification(
//           expoPushToken,
//           `🚨 VineSafe Alert - Room ${alert.room_id}`,
//           alert.message
//         );

//         console.log(
//           `✅ Notification sent for ${alert.type}`
//         );

//       } catch (error) {
//         console.error(
//           `❌ Notification failed for token ${expoPushToken}:`,
//           error.message
//         );
//       }
//     }
//   });
// }

// // =====================================================
// // POST /api/sensor
// // RECEIVE SENSOR DATA
// // =====================================================

// router.post("/", (req, res) => {

//   console.log("========================================");
//   console.log("📡 SENSOR DATA RECEIVED");
//   console.log(req.body);
//   console.log("========================================");

//   // ===================================================
//   // GET SENSOR VALUES
//   // ===================================================

//   const {
//     room_id,
//     temperature,
//     humidity,
//     gas_value,
//   } = req.body;

//   // ===================================================
//   // VALIDATION
//   // ===================================================

//   if (
//     room_id === undefined ||
//     temperature === undefined ||
//     humidity === undefined ||
//     gas_value === undefined
//   ) {
//     return res.status(400).json({
//       success: false,
//       message:
//         "room_id, temperature, humidity and gas_value are required",
//     });
//   }

//   // ===================================================
//   // GET PREVIOUS SENSOR VALUES
//   // ===================================================

//   const latestSql = `
//     SELECT

//       (
//         SELECT sensor_id
//         FROM sensor_data
//         WHERE room_id = ?
//         ORDER BY sensor_id DESC
//         LIMIT 1
//       ) AS last_sensor_id,

//       (
//         SELECT temperature
//         FROM sensor_data
//         WHERE room_id = ?
//           AND temperature IS NOT NULL
//         ORDER BY sensor_id DESC
//         LIMIT 1
//       ) AS last_temperature,

//       (
//         SELECT humidity
//         FROM sensor_data
//         WHERE room_id = ?
//           AND humidity IS NOT NULL
//         ORDER BY sensor_id DESC
//         LIMIT 1
//       ) AS last_humidity,

//       (
//         SELECT gas_value
//         FROM sensor_data
//         WHERE room_id = ?
//           AND gas_value IS NOT NULL
//         ORDER BY sensor_id DESC
//         LIMIT 1
//       ) AS last_gas,

//       (
//         SELECT door_status
//         FROM sensor_data
//         WHERE room_id = ?
//           AND door_status IS NOT NULL
//         ORDER BY sensor_id DESC
//         LIMIT 1
//       ) AS last_door,

//       (
//         SELECT fan_status
//         FROM sensor_data
//         WHERE room_id = ?
//           AND fan_status IS NOT NULL
//         ORDER BY sensor_id DESC
//         LIMIT 1
//       ) AS last_fan
//   `;

//   db.query(
//     latestSql,
//     [
//       room_id,
//       room_id,
//       room_id,
//       room_id,
//       room_id,
//       room_id
//     ],
//     (latestError, latestResults) => {

//       if (latestError) {
//         console.error(
//           "❌ Failed to get previous sensor data:",
//           latestError.message
//         );

//         return res.status(500).json({
//           success: false,
//           message:
//             "Failed to compare previous sensor data",
//           error: latestError.message
//         });
//       }

//       const previous =
//         latestResults[0] || {};

//       // =================================================
//       // CURRENT DOOR AND FAN VALUES
//       // =================================================

//       const door_status =
//         req.body.door_status !== undefined
//           ? req.body.door_status
//           : "Closed";

//       const fan_status =
//         req.body.fan_status !== undefined
//           ? req.body.fan_status
//           : "OFF";

//       // =================================================
//       // CHECK WHICH VALUES CHANGED
//       // =================================================

//       const temperatureChanged =
//         previous.last_temperature === null ||
//         previous.last_temperature === undefined ||
//         Number(previous.last_temperature) !==
//           Number(temperature);

//       const humidityChanged =
//         previous.last_humidity === null ||
//         previous.last_humidity === undefined ||
//         Number(previous.last_humidity) !==
//           Number(humidity);

//       const gasChanged =
//         previous.last_gas === null ||
//         previous.last_gas === undefined ||
//         Number(previous.last_gas) !==
//           Number(gas_value);

//       const doorChanged =
//         previous.last_door === null ||
//         previous.last_door === undefined ||
//         previous.last_door !== door_status;

//       const fanChanged =
//         previous.last_fan === null ||
//         previous.last_fan === undefined ||
//         previous.last_fan !== fan_status;

//       const anyChanged =
//         temperatureChanged ||
//         humidityChanged ||
//         gasChanged ||
//         doorChanged ||
//         fanChanged;

//       // =================================================
//       // NOTHING CHANGED
//       // =================================================

//       if (!anyChanged) {

//         console.log(
//           "ℹ️ No sensor value changed. No new row inserted."
//         );

//         return res.status(200).json({
//           success: true,
//           message:
//             "No sensor value changed. Data not stored.",
//           sensor_id:
//             previous.last_sensor_id || null,
//           data_changed: false
//         });
//       }

//       // =================================================
//       // INSERT ONLY CHANGED VALUES
//       // =================================================

//       const sensorSql = `
//         INSERT INTO sensor_data
//         (
//           room_id,
//           temperature,
//           humidity,
//           gas_value,
//           door_status,
//           fan_status
//         )
//         VALUES (?, ?, ?, ?, ?, ?)
//       `;

//       const sensorValues = [
//         room_id,
//         temperatureChanged
//           ? temperature
//           : null,
//         humidityChanged
//           ? humidity
//           : null,
//         gasChanged
//           ? gas_value
//           : null,
//         doorChanged
//           ? door_status
//           : null,
//         fanChanged
//           ? fan_status
//           : null
//       ];

//       db.query(
//         sensorSql,
//         sensorValues,
//         (err, result) => {

//           if (err) {
//             console.error(
//               "❌ Sensor data insert failed:",
//               err.message
//             );

//             return res.status(500).json({
//               success: false,
//               message:
//                 "Failed to save sensor data",
//               error:
//                 err.message,
//             });
//           }

//           // =================================================
//           // SENSOR ID
//           // =================================================

//           const sensor_id =
//             result.insertId;

//           console.log(
//             "✅ Sensor data saved"
//           );

//           console.log(
//             "Sensor ID:",
//             sensor_id
//           );

//           console.log(
//             "Changed values:",
//             {
//               temperatureChanged,
//               humidityChanged,
//               gasChanged,
//               doorChanged,
//               fanChanged
//             }
//           );

//           // =================================================
//           // SAVE SENSOR DATA TO EXCEL
//           // =================================================

//           saveToExcel({
//             sensor_id: sensor_id,
//             room_id: room_id,
//             temperature:
//               temperatureChanged
//                 ? temperature
//                 : null,
//             humidity:
//               humidityChanged
//                 ? humidity
//                 : null,
//             gas_value:
//               gasChanged
//                 ? gas_value
//                 : null,
//             door_status:
//               doorChanged
//                 ? door_status
//                 : null,
//             fan_status:
//               fanChanged
//                 ? fan_status
//                 : null,
//             recorded_at: new Date()
//           })
//             .then(() => {
//               console.log(
//                 "📊 Sensor data saved to Excel"
//               );
//             })
//             .catch((excelError) => {
//               console.error(
//                 "❌ Excel save failed:",
//                 excelError.message
//               );
//             });

//           // =================================================
//           // DETECT CURRENT ALERT CONDITIONS
//           // =================================================

//           const currentAlerts = [];

//           // =================================================
//           // HIGH TEMPERATURE
//           // =================================================

//           if (temperature > TEMP_HIGH) {

//             currentAlerts.push({
//               type:
//                 "HIGH_TEMPERATURE",

//               message:
//                 `Temperature is too high in Room ${room_id}`,

//               value:
//                 temperature,
//             });
//           }

//           // =================================================
//           // LOW TEMPERATURE
//           // =================================================

//           if (temperature < TEMP_LOW) {

//             currentAlerts.push({
//               type:
//                 "LOW_TEMPERATURE",

//               message:
//                 `Temperature is too low in Room ${room_id}`,

//               value:
//                 temperature,
//             });
//           }

//           // =================================================
//           // HIGH HUMIDITY
//           // =================================================

//           if (humidity > HUM_HIGH) {

//             currentAlerts.push({
//               type:
//                 "HIGH_HUMIDITY",

//               message:
//                 `Humidity is too high in Room ${room_id}`,

//               value:
//                 humidity,
//             });
//           }

//           // =================================================
//           // LOW HUMIDITY
//           // =================================================

//           if (humidity < HUM_LOW) {

//             currentAlerts.push({
//               type:
//                 "LOW_HUMIDITY",

//               message:
//                 `Humidity is too low in Room ${room_id}`,

//               value:
//                 humidity,
//             });
//           }

//           // =================================================
//           // HIGH GAS
//           // =================================================

//           if (gas_value > GAS_HIGH) {

//             currentAlerts.push({
//               type:
//                 "HIGH_GAS",

//               message:
//                 `Gas level is too high in Room ${room_id}`,

//               value:
//                 gas_value,
//             });
//           }

//           console.log(
//             "🔎 Current alert conditions:",
//             currentAlerts.map(
//               alert => alert.type
//             )
//           );

//           // =================================================
//           // FIND CURRENT ACTIVE ALERTS
//           // =================================================

//           const activeAlertsSql = `

//             SELECT
//               alert_id,
//               alert_type

//             FROM alerts

//             WHERE room_id = ?

//               AND status = 'Active'

//           `;

//           db.query(
//             activeAlertsSql,
//             [room_id],
//             (activeError, activeAlerts) => {

//               if (activeError) {

//                 console.error(
//                   "❌ Active alert check failed:",
//                   activeError.message
//                 );

//                 return res.status(500).json({

//                   success: false,

//                   message:
//                     "Sensor saved but active alert check failed",

//                   sensor_id,

//                   error:
//                     activeError.message,

//                 });
//               }

//               // =================================================
//               // GET ACTIVE ALERT TYPES
//               // =================================================

//               const activeAlertTypes =
//                 activeAlerts.map(
//                   alert =>
//                     alert.alert_type
//                 );

//               // =================================================
//               // FIND ALERTS THAT ARE NOW SAFE
//               // =================================================

//               const alertsToResolve =
//                 activeAlerts.filter(

//                   activeAlert =>

//                     !currentAlerts.some(

//                       currentAlert =>

//                         currentAlert.type ===
//                         activeAlert.alert_type

//                     )

//                 );

//               // =================================================
//               // CREATED ALERT IDS
//               // =================================================

//               const createdAlerts = [];

//               const alreadyActiveAlerts = [];

//               // =================================================
//               // RESOLVE OLD ALERTS
//               // =================================================

//               const resolveNext = (index) => {

//                 if (
//                   index >=
//                   alertsToResolve.length
//                 ) {

//                   createNextAlert(0);

//                   return;
//                 }

//                 const alertToResolve =
//                   alertsToResolve[index];

//                 const resolveSql = `

//                   UPDATE alerts

//                   SET
//                     status = 'Resolved',
//                     resolved_at = NOW()

//                   WHERE alert_id = ?

//                     AND status = 'Active'

//                 `;

//                 db.query(

//                   resolveSql,

//                   [alertToResolve.alert_id],

//                   (resolveError) => {

//                     if (resolveError) {

//                       console.error(
//                         "❌ Alert resolution failed:",
//                         resolveError.message
//                       );

//                       return res.status(500).json({

//                         success: false,

//                         message:
//                           "Sensor saved but alert resolution failed",

//                         sensor_id,

//                         error:
//                           resolveError.message,

//                       });
//                     }

//                     console.log(
//                       `✅ ALERT RESOLVED: ${alertToResolve.alert_type}`
//                     );

//                     resolveNext(
//                       index + 1
//                     );

//                   }

//                 );

//               };

//               // =================================================
//               // CREATE NEW ALERTS
//               // =================================================

//               const createNextAlert = (index) => {

//                 // =================================================
//                 // ALL ALERTS PROCESSED
//                 // =================================================

//                 if (
//                   index >=
//                   currentAlerts.length
//                 ) {

//                   console.log(
//                     "========================================"
//                   );

//                   console.log(
//                     "✅ SENSOR PROCESS COMPLETED"
//                   );

//                   console.log(
//                     "Created alerts:",
//                     createdAlerts
//                   );

//                   console.log(
//                     "Already active:",
//                     alreadyActiveAlerts
//                   );

//                   console.log(
//                     "Resolved:",
//                     alertsToResolve.map(
//                       alert =>
//                         alert.alert_type
//                     )
//                   );

//                   console.log(
//                     "========================================"
//                   );

//                   return res.status(200).json({

//                     success: true,

//                     message:
//                       "Sensor data saved successfully",

//                     sensor_id,

//                     alert_created:
//                       createdAlerts.length > 0,

//                     alert_ids:
//                       createdAlerts,

//                     alerts_already_active:
//                       alreadyActiveAlerts,

//                     alerts_resolved:
//                       alertsToResolve.map(
//                         alert =>
//                           alert.alert_type
//                       ),

//                   });

//                 }

//                 // =================================================
//                 // CURRENT ALERT
//                 // =================================================

//                 const alert =
//                   currentAlerts[index];

//                 // =================================================
//                 // CHECK IF ALERT ALREADY ACTIVE
//                 // =================================================

//                 if (
//                   activeAlertTypes.includes(
//                     alert.type
//                   )
//                 ) {

//                   console.log(
//                     `⚠️ ${alert.type} already active for Room ${room_id}`
//                   );

//                   alreadyActiveAlerts.push(
//                     alert.type
//                   );

//                   createNextAlert(
//                     index + 1
//                   );

//                   return;
//                 }

//                 // =================================================
//                 // INSERT NEW ALERT
//                 // =================================================

//                 const alertSql = `

//                   INSERT INTO alerts

//                   (
//                     room_id,
//                     sensor_id,
//                     alert_type,
//                     message,
//                     sensor_value,
//                     status
//                   )

//                   VALUES
//                   (?, ?, ?, ?, ?, 'Active')

//                 `;

//                 const alertValues = [

//                   room_id,

//                   sensor_id,

//                   alert.type,

//                   alert.message,

//                   alert.value,

//                 ];

//                 db.query(

//                   alertSql,

//                   alertValues,

//                   (alertError, alertResult) => {

//                     if (alertError) {

//                       console.error(
//                         "❌ Alert creation failed:",
//                         alertError.message
//                       );

//                       return res.status(500).json({

//                         success: false,

//                         message:
//                           "Sensor saved but alert creation failed",

//                         sensor_id,

//                         error:
//                           alertError.message,

//                       });

//                     }

//                     // =================================================
//                     // ALERT CREATED
//                     // =================================================

//                     const alert_id =
//                       alertResult.insertId;

//                     console.log(
//                       "🚨 ALERT CREATED"
//                     );

//                     console.log(
//                       "Alert ID:",
//                       alert_id
//                     );

//                     console.log(
//                       "Alert Type:",
//                       alert.type
//                     );

//                     console.log(
//                       "Room:",
//                       room_id
//                     );

//                     console.log(
//                       "Value:",
//                       alert.value
//                     );

//                     createdAlerts.push(
//                       alert_id
//                     );

//                     // =================================================
//                     // AUTOMATIC PUSH NOTIFICATION
//                     // =================================================

//                     sendAlertNotification({

//                       type:
//                         alert.type,

//                       room_id:
//                         room_id,

//                       message:
//                         alert.message,

//                       value:
//                         alert.value,

//                     });

//                     // =================================================
//                     // NEXT ALERT
//                     // =================================================

//                     createNextAlert(
//                       index + 1
//                     );

//                   }

//                 );

//               };

//               // =================================================
//               // START
//               // =================================================

//               resolveNext(0);

//             }

//           );

//         }

//       );

//     }

//   );

// });

// // =====================================================
// // GET /api/sensor
// // GET ALL SENSOR DATA
// // =====================================================

// router.get("/", (req, res) => {

//   const sql = `

//     SELECT

//       sensor_id,
//       room_id,
//       temperature,
//       humidity,
//       gas_value,
//       door_status,
//       fan_status,
//       recorded_at

//     FROM sensor_data

//     ORDER BY sensor_id DESC

//   `;

//   db.query(

//     sql,

//     (err, results) => {

//       if (err) {

//         console.error(
//           "❌ Failed to fetch sensor data:",
//           err.message
//         );

//         return res.status(500).json({

//           success: false,

//           message:
//             "Failed to fetch sensor data",

//           error:
//             err.message,

//         });

//       }

//       res.status(200).json({

//         success: true,

//         count:
//           results.length,

//         data:
//           results,

//       });

//     }

//   );

// });

// // =====================================================
// // EXPORT ROUTER
// // =====================================================

// module.exports = router;







const express = require("express");
const router = express.Router();
const db = require("../database/db");

const { saveToExcel } = require("../excel");

const {
  sendPushNotification,
} = require("../services/notificationService");

// =====================================================
// ALERT THRESHOLDS
// =====================================================

const TEMP_LOW = 18;
const TEMP_HIGH = 30;

const HUM_LOW = 40;
const HUM_HIGH = 70;

const GAS_HIGH = 600;

// =====================================================
// SEND NOTIFICATION TO ALL SAVED DEVICES
// =====================================================

function sendAlertNotification(alert) {
  const tokenSql = `
    SELECT expo_push_token
    FROM push_tokens
  `;

  db.query(tokenSql, async (tokenError, tokens) => {
    if (tokenError) {
      console.error(
        "❌ Failed to get push tokens:",
        tokenError.message
      );
      return;
    }

    if (!tokens || tokens.length === 0) {
      console.log("⚠️ No Expo push tokens found");
      return;
    }

    console.log(
      `📱 Sending notification to ${tokens.length} device(s)`
    );

    for (const tokenRow of tokens) {
      const expoPushToken = tokenRow.expo_push_token;

      try {
        await sendPushNotification(
          expoPushToken,
          `🚨 VineSafe Alert - Room ${alert.room_id}`,
          alert.message
        );

        console.log(
          `✅ Notification sent for ${alert.type}`
        );
      } catch (error) {
        console.error(
          `❌ Notification failed for token ${expoPushToken}:`,
          error.message
        );
      }
    }
  });
}

// =====================================================
// POST /api/sensor
// RECEIVE SENSOR DATA
// =====================================================

router.post("/", (req, res) => {

  console.log("========================================");
  console.log("📡 SENSOR DATA RECEIVED");
  console.log(req.body);
  console.log("========================================");

  // ===================================================
  // GET SENSOR VALUES
  // ===================================================

  const {
    room_id,
    temperature,
    humidity,
    gas_value,
  } = req.body;

  // ===================================================
  // VALIDATION
  // ===================================================

  if (
    room_id === undefined ||
    temperature === undefined ||
    humidity === undefined ||
    gas_value === undefined
  ) {
    return res.status(400).json({
      success: false,
      message:
        "room_id, temperature, humidity and gas_value are required",
    });
  }

  // ===================================================
  // GET PREVIOUS SENSOR VALUES
  // ===================================================

  const latestSql = `
    SELECT

      (
        SELECT sensor_id
        FROM sensor_data
        WHERE room_id = ?
        ORDER BY sensor_id DESC
        LIMIT 1
      ) AS last_sensor_id,

      (
        SELECT temperature
        FROM sensor_data
        WHERE room_id = ?
          AND temperature IS NOT NULL
        ORDER BY sensor_id DESC
        LIMIT 1
      ) AS last_temperature,

      (
        SELECT humidity
        FROM sensor_data
        WHERE room_id = ?
          AND humidity IS NOT NULL
        ORDER BY sensor_id DESC
        LIMIT 1
      ) AS last_humidity,

      (
        SELECT gas_value
        FROM sensor_data
        WHERE room_id = ?
          AND gas_value IS NOT NULL
        ORDER BY sensor_id DESC
        LIMIT 1
      ) AS last_gas,

      (
        SELECT door_status
        FROM sensor_data
        WHERE room_id = ?
          AND door_status IS NOT NULL
        ORDER BY sensor_id DESC
        LIMIT 1
      ) AS last_door,

      (
        SELECT fan_status
        FROM sensor_data
        WHERE room_id = ?
          AND fan_status IS NOT NULL
        ORDER BY sensor_id DESC
        LIMIT 1
      ) AS last_fan
  `;

  db.query(
    latestSql,
    [
      room_id,
      room_id,
      room_id,
      room_id,
      room_id,
      room_id
    ],
    (latestError, latestResults) => {

      if (latestError) {
        console.error(
          "❌ Failed to get previous sensor data:",
          latestError.message
        );

        return res.status(500).json({
          success: false,
          message:
            "Failed to compare previous sensor data",
          error: latestError.message
        });
      }

      const previous =
        latestResults[0] || {};

      // =================================================
      // CURRENT DOOR AND FAN VALUES
      // =================================================

      const door_status =
        req.body.door_status !== undefined
          ? req.body.door_status
          : "Closed";

      const fan_status =
        req.body.fan_status !== undefined
          ? req.body.fan_status
          : "OFF";

      // =================================================
      // CHECK WHICH VALUES CHANGED
      // =================================================

      const temperatureChanged =
        previous.last_temperature === null ||
        previous.last_temperature === undefined ||
        Number(previous.last_temperature) !==
          Number(temperature);

      const humidityChanged =
        previous.last_humidity === null ||
        previous.last_humidity === undefined ||
        Number(previous.last_humidity) !==
          Number(humidity);

      const gasChanged =
        previous.last_gas === null ||
        previous.last_gas === undefined ||
        Number(previous.last_gas) !==
          Number(gas_value);

      const doorChanged =
        previous.last_door === null ||
        previous.last_door === undefined ||
        previous.last_door !== door_status;

      const fanChanged =
        previous.last_fan === null ||
        previous.last_fan === undefined ||
        previous.last_fan !== fan_status;

      const anyChanged =
        temperatureChanged ||
        humidityChanged ||
        gasChanged ||
        doorChanged ||
        fanChanged;

      // =================================================
      // NOTHING CHANGED
      // =================================================

      if (!anyChanged) {

        console.log(
          "ℹ️ No sensor value changed. No new row inserted."
        );

        return res.status(200).json({
          success: true,
          message:
            "No sensor value changed. Data not stored.",
          sensor_id:
            previous.last_sensor_id || null,
          data_changed: false
        });
      }

      // =================================================
      // INSERT ONLY CHANGED VALUES
      // =================================================

      const sensorSql = `
        INSERT INTO sensor_data
        (
          room_id,
          temperature,
          humidity,
          gas_value,
          door_status,
          fan_status
        )
        VALUES (?, ?, ?, ?, ?, ?)
      `;

      const sensorValues = [
        room_id,

        temperatureChanged
          ? temperature
          : null,

        humidityChanged
          ? humidity
          : null,

        gasChanged
          ? gas_value
          : null,

        doorChanged
          ? door_status
          : null,

        fanChanged
          ? fan_status
          : null
      ];

      db.query(
        sensorSql,
        sensorValues,
        (err, result) => {

          if (err) {
            console.error(
              "❌ Sensor data insert failed:",
              err.message
            );

            return res.status(500).json({
              success: false,
              message:
                "Failed to save sensor data",
              error:
                err.message,
            });
          }

          // =================================================
          // SENSOR ID
          // =================================================

          const sensor_id =
            result.insertId;

          console.log(
            "✅ Sensor data saved"
          );

          console.log(
            "Sensor ID:",
            sensor_id
          );

          console.log(
            "Changed values:",
            {
              temperatureChanged,
              humidityChanged,
              gasChanged,
              doorChanged,
              fanChanged
            }
          );

          // =================================================
          // SAVE SENSOR DATA TO EXCEL
          // =================================================

          saveToExcel({
            sensor_id: sensor_id,
            room_id: room_id,

            temperature:
              temperatureChanged
                ? temperature
                : null,

            humidity:
              humidityChanged
                ? humidity
                : null,

            gas_value:
              gasChanged
                ? gas_value
                : null,

            door_status:
              doorChanged
                ? door_status
                : null,

            fan_status:
              fanChanged
                ? fan_status
                : null,

            recorded_at: new Date()
          })
            .then(() => {
              console.log(
                "📊 Sensor data saved to Excel"
              );
            })
            .catch((excelError) => {
              console.error(
                "❌ Excel save failed:",
                excelError.message
              );
            });

          // =================================================
          // DETECT CURRENT ALERT CONDITIONS
          // =================================================

          const currentAlerts = [];

          // =================================================
          // HIGH TEMPERATURE
          // =================================================

          if (temperature > TEMP_HIGH) {

            currentAlerts.push({
              type:
                "HIGH_TEMPERATURE",

              message:
                `Temperature is too high in Room ${room_id}`,

              value:
                temperature,
            });
          }

          // =================================================
          // LOW TEMPERATURE
          // =================================================

          if (temperature < TEMP_LOW) {

            currentAlerts.push({
              type:
                "LOW_TEMPERATURE",

              message:
                `Temperature is too low in Room ${room_id}`,

              value:
                temperature,
            });
          }

          // =================================================
          // HIGH HUMIDITY
          // =================================================

          if (humidity > HUM_HIGH) {

            currentAlerts.push({
              type:
                "HIGH_HUMIDITY",

              message:
                `Humidity is too high in Room ${room_id}`,

              value:
                humidity,
            });
          }

          // =================================================
          // LOW HUMIDITY
          // =================================================

          if (humidity < HUM_LOW) {

            currentAlerts.push({
              type:
                "LOW_HUMIDITY",

              message:
                `Humidity is too low in Room ${room_id}`,

              value:
                humidity,
            });
          }

          // =================================================
          // HIGH GAS
          // =================================================

          if (gas_value > GAS_HIGH) {

            currentAlerts.push({
              type:
                "HIGH_GAS",

              message:
                `Gas level is too high in Room ${room_id}`,

              value:
                gas_value,
            });
          }

          console.log(
            "🔎 Current alert conditions:",
            currentAlerts.map(
              alert => alert.type
            )
          );

          // =================================================
          // FIND CURRENT ACTIVE ALERTS
          // =================================================

          const activeAlertsSql = `

            SELECT
              alert_id,
              alert_type

            FROM alerts

            WHERE room_id = ?

              AND status = 'Active'

          `;

          db.query(
            activeAlertsSql,
            [room_id],
            (activeError, activeAlerts) => {

              if (activeError) {

                console.error(
                  "❌ Active alert check failed:",
                  activeError.message
                );

                return res.status(500).json({

                  success: false,

                  message:
                    "Sensor saved but active alert check failed",

                  sensor_id,

                  error:
                    activeError.message,

                });
              }

              // =================================================
              // GET ACTIVE ALERT TYPES
              // =================================================

              const activeAlertTypes =
                activeAlerts.map(
                  alert =>
                    alert.alert_type
                );

              // =================================================
              // FIND ALERTS THAT ARE NOW SAFE
              // =================================================

              const alertsToResolve =
                activeAlerts.filter(

                  activeAlert =>

                    !currentAlerts.some(

                      currentAlert =>

                        currentAlert.type ===
                        activeAlert.alert_type

                    )

                );

              // =================================================
              // CREATED ALERT IDS
              // =================================================

              const createdAlerts = [];

              const alreadyActiveAlerts = [];

              // =================================================
              // RESOLVE OLD ALERTS
              // =================================================

              const resolveNext = (index) => {

                if (
                  index >=
                  alertsToResolve.length
                ) {

                  createNextAlert(0);

                  return;
                }

                const alertToResolve =
                  alertsToResolve[index];

                const resolveSql = `

                  UPDATE alerts

                  SET
                    status = 'Resolved',
                    resolved_at = NOW()

                  WHERE alert_id = ?

                    AND status = 'Active'

                `;

                db.query(

                  resolveSql,

                  [alertToResolve.alert_id],

                  (resolveError) => {

                    if (resolveError) {

                      console.error(
                        "❌ Alert resolution failed:",
                        resolveError.message
                      );

                      return res.status(500).json({

                        success: false,

                        message:
                          "Sensor saved but alert resolution failed",

                        sensor_id,

                        error:
                          resolveError.message,

                      });
                    }

                    console.log(
                      `✅ ALERT RESOLVED: ${alertToResolve.alert_type}`
                    );

                    resolveNext(
                      index + 1
                    );

                  }

                );

              };

              // =================================================
              // CREATE NEW ALERTS
              // =================================================

              const createNextAlert = (index) => {

                // =================================================
                // ALL ALERTS PROCESSED
                // =================================================

                if (
                  index >=
                  currentAlerts.length
                ) {

                  console.log(
                    "========================================"
                  );

                  console.log(
                    "✅ SENSOR PROCESS COMPLETED"
                  );

                  console.log(
                    "Created alerts:",
                    createdAlerts
                  );

                  console.log(
                    "Already active:",
                    alreadyActiveAlerts
                  );

                  console.log(
                    "Resolved:",
                    alertsToResolve.map(
                      alert =>
                        alert.alert_type
                    )
                  );

                  console.log(
                    "========================================"
                  );

                  return res.status(200).json({

                    success: true,

                    message:
                      "Sensor data saved successfully",

                    sensor_id,

                    alert_created:
                      createdAlerts.length > 0,

                    alert_ids:
                      createdAlerts,

                    alerts_already_active:
                      alreadyActiveAlerts,

                    alerts_resolved:
                      alertsToResolve.map(
                        alert =>
                          alert.alert_type
                      ),

                  });
                }

                // =================================================
                // CURRENT ALERT
                // =================================================

                const alert =
                  currentAlerts[index];

                // =================================================
                // CHECK IF ALERT ALREADY ACTIVE
                // =================================================

                if (
                  activeAlertTypes.includes(
                    alert.type
                  )
                ) {

                  console.log(
                    `⚠️ ${alert.type} already active for Room ${room_id}`
                  );

                  alreadyActiveAlerts.push(
                    alert.type
                  );

                  createNextAlert(
                    index + 1
                  );

                  return;
                }

                // =================================================
                // INSERT NEW ALERT
                // =================================================

                const alertSql = `

                  INSERT INTO alerts

                  (
                    room_id,
                    sensor_id,
                    alert_type,
                    message,
                    sensor_value,
                    status
                  )

                  VALUES
                  (?, ?, ?, ?, ?, 'Active')

                `;

                const alertValues = [

                  room_id,

                  sensor_id,

                  alert.type,

                  alert.message,

                  alert.value,

                ];

                db.query(

                  alertSql,

                  alertValues,

                  (alertError, alertResult) => {

                    if (alertError) {

                      console.error(
                        "❌ Alert creation failed:",
                        alertError.message
                      );

                      return res.status(500).json({

                        success: false,

                        message:
                          "Sensor saved but alert creation failed",

                        sensor_id,

                        error:
                          alertError.message,

                      });
                    }

                    // =================================================
                    // ALERT CREATED
                    // =================================================

                    const alert_id =
                      alertResult.insertId;

                    console.log(
                      "🚨 ALERT CREATED"
                    );

                    console.log(
                      "Alert ID:",
                      alert_id
                    );

                    console.log(
                      "Alert Type:",
                      alert.type
                    );

                    console.log(
                      "Room:",
                      room_id
                    );

                    console.log(
                      "Value:",
                      alert.value
                    );

                    createdAlerts.push(
                      alert_id
                    );

                    // =================================================
                    // AUTOMATIC PUSH NOTIFICATION
                    // =================================================

                    sendAlertNotification({

                      type:
                        alert.type,

                      room_id:
                        room_id,

                      message:
                        alert.message,

                      value:
                        alert.value,

                    });

                    // =================================================
                    // NEXT ALERT
                    // =================================================

                    createNextAlert(
                      index + 1
                    );

                  }

                );

              };

              // =================================================
              // START
              // =================================================

              resolveNext(0);

            }

          );

        }

      );

    }

  );

});

// =====================================================
// GET /api/sensor
// GET CURRENT SENSOR STATE
// =====================================================
//
// IMPORTANT:
// Database stores only CHANGED values.
// Therefore some columns in the newest row can be NULL.
//
// This API reconstructs the latest known value for
// temperature, humidity, gas, door and fan.
//
// =====================================================

router.get("/", (req, res) => {

  const sql = `

    SELECT

      rooms.room_id,

      (
        SELECT sensor_id
        FROM sensor_data
        WHERE room_id = rooms.room_id
        ORDER BY sensor_id DESC
        LIMIT 1
      ) AS sensor_id,

      (
        SELECT temperature
        FROM sensor_data
        WHERE room_id = rooms.room_id
          AND temperature IS NOT NULL
        ORDER BY sensor_id DESC
        LIMIT 1
      ) AS temperature,

      (
        SELECT humidity
        FROM sensor_data
        WHERE room_id = rooms.room_id
          AND humidity IS NOT NULL
        ORDER BY sensor_id DESC
        LIMIT 1
      ) AS humidity,

      (
        SELECT gas_value
        FROM sensor_data
        WHERE room_id = rooms.room_id
          AND gas_value IS NOT NULL
        ORDER BY sensor_id DESC
        LIMIT 1
      ) AS gas_value,

      (
        SELECT door_status
        FROM sensor_data
        WHERE room_id = rooms.room_id
          AND door_status IS NOT NULL
        ORDER BY sensor_id DESC
        LIMIT 1
      ) AS door_status,

      (
        SELECT fan_status
        FROM sensor_data
        WHERE room_id = rooms.room_id
          AND fan_status IS NOT NULL
        ORDER BY sensor_id DESC
        LIMIT 1
      ) AS fan_status,

      (
        SELECT recorded_at
        FROM sensor_data
        WHERE room_id = rooms.room_id
        ORDER BY sensor_id DESC
        LIMIT 1
      ) AS recorded_at

    FROM
      (
        SELECT DISTINCT room_id
        FROM sensor_data
      ) AS rooms

    ORDER BY rooms.room_id ASC

  `;

  db.query(
    sql,
    (err, results) => {

      if (err) {

        console.error(
          "❌ Failed to fetch current sensor data:",
          err.message
        );

        return res.status(500).json({

          success: false,

          message:
            "Failed to fetch current sensor data",

          error:
            err.message,

        });
      }

      res.status(200).json({

        success: true,

        count:
          results.length,

        data:
          results,

      });

    }
  );

});

// =====================================================
// EXPORT ROUTER
// =====================================================

module.exports = router;