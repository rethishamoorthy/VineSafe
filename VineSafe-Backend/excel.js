const ExcelJS = require("exceljs");
const path = require("path");

const filePath = path.join(
  __dirname,
  "VineSafe_Sensor_Data.xlsx"
);

async function saveToExcel(data) {
  const workbook = new ExcelJS.Workbook();

  try {
    await workbook.xlsx.readFile(filePath);
  } catch (error) {
    workbook.addWorksheet("Sensor Data");
  }

  const sheet = workbook.getWorksheet("Sensor Data");

  if (sheet.rowCount === 0) {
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
  }

  sheet.addRow([
    data.sensor_id,
    data.room_id,
    data.temperature,
    data.humidity,
    data.gas_value,
    data.door_status,
    data.fan_status,
    data.recorded_at
  ]);

  await workbook.xlsx.writeFile(filePath);

  // Send data to Google Sheets
  const googleSheetsUrl =
    process.env.GOOGLE_SHEETS_WEBHOOK_URL;

  if (googleSheetsUrl) {
    try {
      await fetch(googleSheetsUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          sensor_id: data.sensor_id,
          room_id: data.room_id,
          temperature: data.temperature,
          humidity: data.humidity,
          gas_value: data.gas_value,
          door_status: data.door_status,
          fan_status: data.fan_status,
          recorded_at: data.recorded_at
        })
      });

      console.log(
        "☁️ Sensor data sent to Google Sheets"
      );

    } catch (error) {
      console.error(
        "❌ Google Sheets update failed:",
        error.message
      );
    }
  }
}

module.exports = {
  saveToExcel
};