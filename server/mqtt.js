const mqtt = require("mqtt");
const pool = require("./db");

module.exports = (io) => {
    const client = mqtt.connect(process.env.MQTT_URL);

    client.on("connect", () => {
        client.subscribe("smartbin/+/data");
    });

    client.on("message", async (topic, message) => {
        const data = JSON.parse(message.toString());

        await pool.query(
            "INSERT INTO bin_readings (bin_id, fill_level) VALUES ($1, $2)",
            [data.bin_id, data.fill_level]
        );

        io.emit("bin_update", data);
    });
};
