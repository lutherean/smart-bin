const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
require("dotenv").config();

const pool = require("./db");
const mqttHandler = require("./mqtt");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.get("/api/latest/:binId", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM bin_readings WHERE bin_id=$1 AND fill_level > 0 ORDER BY created_at DESC LIMIT 1",
            [req.params.binId]
        );
        res.json(result.rows[0] || null);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Database error" });
    }
});

mqttHandler(io);

server.listen(5000, () => {
    console.log("Backend running on port 5000");
});
