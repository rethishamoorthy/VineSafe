const ExcelJS = require("exceljs");
const path = require("path");

const db = require("./database/db");

const filePath = path.join(
  __dirname,
  "VineSafe_Sensor_Data.xlsx"
);

async function exportData() {
  console.log("📊 Starting MySQL → Excel export...");

  db.query(
    `SELECT
      sensor_id,
      room_id,
      temperature,
      humidity,
      gas_value,
      door_status,
      fan_status,
      recorded_at
    FROM sensor_data
    ORDER BY sensor_id ASC`,
    async (error, results) => {
      if (error) {
        console.error("❌ MySQL error:", error.message);
        return;
      }

      try {
        const workbook = new ExcelJS.Workbook();

        const sheet = workbook.addWorksheet("Sensor Data");

        sheet.addRow([
          "Sensor ID",
          "Room ID",
          "Temperature",
          "Humidity",
          "Gas",
          "Door",
          "Fan",
          "Date & Time"
        ]);

        results.forEach((row) => {
          sheet.addRow([
            row.sensor_id,
            row.room_id,
            row.temperature,
            row.humidity,
            row.gas_value,
            row.door_status,
            row.fan_status,
            row.recorded_at
          ]);
        });

        sheet.getRow(1).font = {
          bold: true
        };

        sheet.columns = [
          { width: 12 },
          { width: 10 },
          { width: 15 },
          { width: 12 },
          { width: 12 },
          { width: 12 },
          { width: 10 },
          { width: 22 }
        ];

        await workbook.xlsx.writeFile(filePath);

        console.log("========================================");
        console.log("✅ Excel export completed");
        console.log("📁 File:", filePath);
        console.log("📊 Records exported:", results.length);
        console.log("========================================");

        process.exit(0);
      } catch (excelError) {
        console.error(
          "❌ Excel error:",
          excelError.message
        );

        process.exit(1);
      }
    }
  );
}

exportData();