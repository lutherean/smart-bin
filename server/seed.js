const pool = require("./db");

async function seed() {
    try {
        console.log("Ensuring table 'bin_readings' exists...");
        await pool.query(`
            CREATE TABLE IF NOT EXISTS bin_readings (
                id SERIAL PRIMARY KEY,
                bin_id VARCHAR(50) NOT NULL,
                fill_level INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        console.log("Seeding dummy data for BIN01...");

        const readings = [
            { bin_id: 'BIN01', fill_level: 12 },
            { bin_id: 'BIN01', fill_level: 42 },
            { bin_id: 'BIN01', fill_level: 63 },
            { bin_id: 'BIN01', fill_level: 89 }
        ];

        for (const reading of readings) {
            await pool.query(
                "INSERT INTO bin_readings (bin_id, fill_level) VALUES ($1, $2)",
                [reading.bin_id, reading.fill_level]
            );
        }

        console.log("Successfully added 4 dummy readings for BIN01.");
    } catch (err) {
        console.error("Error seeding data:", err.message);
    } finally {
        await pool.end();
    }
}

seed();
